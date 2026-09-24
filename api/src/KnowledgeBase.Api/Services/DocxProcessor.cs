using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
namespace KnowledgeBase.Api.Services;

public class DocxProcessor : IDocxProcessor
{
    private readonly ILogger<DocxProcessor> _logger;
    private readonly string _uploadsBasePath;

    public DocxProcessor(
        ILogger<DocxProcessor> logger,
        IConfiguration configuration)
    {
        _logger = logger;
        _uploadsBasePath = configuration["Files:StoragePath"] 
            ?? Path.Combine(Directory.GetCurrentDirectory(), "..", "uploads");
    }

    public async Task<string> ExtractHtmlFromDocxAsync(Stream docxStream, string fileName)
    {
        return await ExtractHtmlWithImagesAsync(docxStream, fileName, 0);
    }

    public async Task<string> ExtractHtmlWithImagesAsync(Stream docxStream, string fileName, int articleId)
    {
        try
        {
            var memoryStream = new MemoryStream();
            await docxStream.CopyToAsync(memoryStream);
            memoryStream.Position = 0;

            using var document = WordprocessingDocument.Open(memoryStream, false);
            var mainDocPart = document.MainDocumentPart;
            
            if (mainDocPart == null || mainDocPart.Document?.Body == null)
            {
                _logger.LogWarning("Invalid DOCX file: no body found in {FileName}", fileName);
                return "<p>[Unable to read document content]</p>";
            }

            var body = mainDocPart.Document.Body;
            var htmlBuilder = new StringBuilder();
            htmlBuilder.AppendLine("<div class=\"article-content\">");

            var numberingDefinitions = LoadNumberingDefinitions(document);
            var imageMap = await ExtractAndSaveImagesAsync(document, articleId);
            var currentListType = ListType.None;
            var elements = body.Elements().ToList();

            for (int i = 0; i < elements.Count; i++)
            {
                var element = elements[i];
                
                switch (element)
                {
                    case Paragraph para:
                        var listType = DetectListType(para, numberingDefinitions);
                        
                        if (listType != ListType.None && currentListType != listType)
                        {
                            if (currentListType != ListType.None)
                            {
                                htmlBuilder.Append(currentListType == ListType.Bullet ? "</ul>\n" : "</ol>\n");
                            }
                            htmlBuilder.Append(listType == ListType.Bullet ? "<ul>\n" : "<ol>\n");
                            currentListType = listType;
                            htmlBuilder.Append($"<li>{ProcessParagraph(para, imageMap)}</li>\n");
                        }
                        else if (listType != ListType.None && listType == currentListType)
                        {
                            htmlBuilder.Append($"<li>{ProcessParagraph(para, imageMap)}</li>\n");
                        }
                        else
                        {
                            if (currentListType != ListType.None)
                            {
                                htmlBuilder.Append(currentListType == ListType.Bullet ? "</ul>\n" : "</ol>\n");
                                currentListType = ListType.None;
                            }

                            var headingLevel = GetHeadingLevel(para);
                            if (headingLevel.HasValue)
                            {
                                var text = GetText(para);
                                htmlBuilder.AppendLine($"<h{headingLevel}>{EscapeHtml(text)}</h{headingLevel}>");
                            }
                            else
                            {
                                htmlBuilder.AppendLine(ProcessParagraph(para, imageMap));
                            }
                        }
                        break;

                    case Table table:
                        if (currentListType != ListType.None)
                        {
                            htmlBuilder.Append(currentListType == ListType.Bullet ? "</ul>\n" : "</ol>\n");
                            currentListType = ListType.None;
                        }
                        htmlBuilder.AppendLine(ProcessTable(table));
                        break;

                    default:
                        break;
                }
            }

            if (currentListType != ListType.None)
            {
                htmlBuilder.Append(currentListType == ListType.Bullet ? "</ul>" : "</ol>");
            }

            htmlBuilder.AppendLine("</div>");
            return htmlBuilder.ToString();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to extract HTML from DOCX: {FileName}", fileName);
            throw;
        }
    }

    private enum ListType { None, Bullet, Number }

    private Dictionary<int, bool> LoadNumberingDefinitions(WordprocessingDocument document)
    {
        var definitions = new Dictionary<int, bool>();
        
        try
        {
            var numberingPart = document.MainDocumentPart?.NumberingDefinitionsPart;
            _logger.LogInformation("Numbering part found: {Found}", numberingPart != null);
            
            if (numberingPart == null || numberingPart.Numbering == null)
                return definitions;

            foreach (var abstractNum in numberingPart.Numbering.Elements<AbstractNum>())
            {
                var abstractNumId = (int)abstractNum.AbstractNumberId.Value;
                _logger.LogInformation("Loading abstractNum ID: {Id}", abstractNumId);
                
                var levels = abstractNum.Elements<Level>().ToList();
                _logger.LogInformation("  Found {Count} Level elements in this AbstractNum", levels.Count);
                
                bool isBullet = false;
                foreach (var level in levels)
                {
                    var levelIdx = level.LevelIndex?.Value ?? 0;
                    var bulletChar = level.LevelText?.Val?.ToString();
                    var numFmt = level.NumberingFormat?.Val?.ToString();
                    
                    _logger.LogInformation("    Level {LevelIdx}: Bullet='{Bullet}', NumFmt='{NumFmt}'", 
                        levelIdx, bulletChar ?? "(null)", numFmt ?? "(null)");
                    
                    if (!string.IsNullOrEmpty(bulletChar) && bulletChar.Contains("•"))
                        isBullet = true;
                    if (!string.IsNullOrEmpty(numFmt) && numFmt.Equals("bullet", StringComparison.OrdinalIgnoreCase))
                        isBullet = true;
                }
                
                _logger.LogInformation("    Final determination: {IsBullet}", isBullet ? "BULLET" : "NUMBER");
                definitions[abstractNumId] = isBullet;
            }
            
            _logger.LogInformation("Total numbering definitions loaded: {Count}", definitions.Count);
            
            // Dump summary
            foreach (var kvp in definitions)
            {
                _logger.LogInformation("Summary: abstractNumId {Id} => {Type}", kvp.Key, kvp.Value ? "BULLET" : "NUMBER");
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Could not load numbering definitions");
        }

        return definitions;
    }

    private ListType DetectListType(Paragraph paragraph, Dictionary<int, bool> numberingDefinitions)
    {
        var text = GetText(paragraph).Trim();

        // CORRECTED: Get style from ParagraphProperties (not directly from paragraph)
        var paraProps = paragraph.Elements<ParagraphProperties>().FirstOrDefault();
        var paraStyle = paraProps?.Elements<ParagraphStyleId>().FirstOrDefault()?.Val?.Value;

        _logger.LogDebug("Paragraph style found: '{Style}'", paraStyle ?? "(none)");

        if (!string.IsNullOrEmpty(paraStyle))
        {
            var lowerStyle = paraStyle.ToLowerInvariant();
            if (lowerStyle.Contains("bullet") || lowerStyle == "listbulletpoint")
            {
                _logger.LogDebug("MATCHED BULLET STYLE!");
                return ListType.Bullet;
            }
            if (lowerStyle.Contains("number") || lowerStyle == "listnumberpoint")
            {
                _logger.LogDebug("MATCHED NUMBER STYLE!");
                return ListType.Number;
            }
        }

        // FALLBACK: Try NumberingProperties (for Word-native lists)
        var numPr = paragraph.Descendants<NumberingProperties>().FirstOrDefault();
        if (numPr != null)
        {
            var numberingId = numPr.Descendants<NumberingId>().FirstOrDefault()?.Val?.Value;
            
            if (numberingId.HasValue && numberingDefinitions.TryGetValue((int)numberingId.Value, out var isBullet))
            {
                return isBullet ? ListType.Bullet : ListType.Number;
            }
        }

        return ListType.None;
    }

    private async Task<Dictionary<string, string>> ExtractAndSaveImagesAsync(
        WordprocessingDocument document, 
        int articleId)
    {
        var imageMap = new Dictionary<string, string>();
        
        if (articleId <= 0)
            return imageMap;

        var articleImagePath = Path.Combine(_uploadsBasePath, "articles", articleId.ToString(), "images");
        Directory.CreateDirectory(articleImagePath);

        try
        {
            var imageParts = document.MainDocumentPart?.ImageParts.ToArray() ?? Array.Empty<ImagePart>();

            foreach (var imagePart in imageParts)
            {
                try
                {
                    // FIXED: ContentType.ContentType is wrong - ContentType is already a string property
                    var contentType = imagePart.ContentType.ToString();
                    var extension = contentType switch
                    {
                        "image/png" => ".png",
                        "image/jpeg" or "image/jpg" => ".jpg",
                        "image/gif" => ".gif",
                        "image/bmp" => ".bmp",
                        "image/webp" => ".webp",
                        _ => ".png"
                    };

                    var imageId = Guid.NewGuid().ToString("N")[..8];
                    var imageFileName = $"{imageId}{extension}";
                    var imageFilePath = Path.Combine(articleImagePath, imageFileName);

                    using var inputStream = imagePart.GetStream(FileMode.Open, FileAccess.Read);
                    using var outputStream = new FileStream(imageFilePath, FileMode.Create);
                    await inputStream.CopyToAsync(outputStream);

                    var relativePath = $"uploads/articles/{articleId}/images/{imageFileName}";
                    
                    var rId = document.MainDocumentPart.GetIdOfPart(imagePart);
                    if (!string.IsNullOrEmpty(rId))
                    {
                        imageMap[rId] = relativePath;
                    }

                    _logger.LogInformation("Extracted image {RId} to {Path}", rId, relativePath);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to extract image part");
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to extract images from DOCX");
        }

        return imageMap;
    }

    private string ProcessParagraph(Paragraph paragraph, Dictionary<string, string>? imageMap = null)
    {
        var runs = paragraph.Elements<Run>().ToList();
        
        if (runs.Count == 0)
            return "<br/>";

        var spanBuilder = new StringBuilder();

        foreach (var run in runs)
        {
            // if (imageMap != null)
            // {
            //     var drawingElement = run.Descendants<DocumentFormat.OpenXml.Drawing.Diagnostic.Drawing>().FirstOrDefault();
            //     if (drawingElement != null)
            //     {
            //         var blip = drawingElement.Descendants<DocumentFormat.OpenXml.Drawing.Blip>().FirstOrDefault();
            //         if (blip?.Embed?.Id != null && imageMap.TryGetValue(blip.Embed.Id, out var imagePath))
            //         {
            //             var imgHtml = $"<img src=\"/{imagePath}\" alt=\"Embedded image\" style=\"max-width: 100%; height: auto; margin: 1em 0;\" />";
            //             spanBuilder.Append(imgHtml);
            //             continue;
            //         }
            //     }
            // }

            var textElements = run.Descendants<Text>().ToList();
            if (textElements.Count == 0)
                continue;

            var text = string.Concat(textElements.Select(t => t.Text));
            if (string.IsNullOrWhiteSpace(text))
                continue;

            var rPr = run.RunProperties;
            var cssStyles = GetInlineStyles(rPr);
            
            if (!string.IsNullOrEmpty(cssStyles))
            {
                spanBuilder.Append($"<span style=\"{cssStyles}\">{EscapeHtml(text)}</span>");
            }
            else
            {
                spanBuilder.Append(EscapeHtml(text));
            }
        }

        return spanBuilder.ToString();
    }

    private static int? GetHeadingLevel(Paragraph paragraph)
    {
        var styleId = paragraph.Elements<ParagraphStyleId>().FirstOrDefault()?.Val?.Value;
        
        if (string.IsNullOrEmpty(styleId))
        {
            var paraProps = paragraph.Elements<ParagraphProperties>().FirstOrDefault();
            styleId = paraProps?.Elements<ParagraphStyleId>().FirstOrDefault()?.Val?.Value;
        }

        if (string.IsNullOrEmpty(styleId))
            return null;

        return styleId switch
        {
            "Title" => 1,
            "Heading1" => 1,
            "Heading2" => 2,
            "Heading3" => 3,
            "Heading4" => 4,
            "Heading5" => 5,
            "Heading6" => 6,
            _ => null
        };
    }

    private static string GetText(OpenXmlElement element)
    {
        var builder = new StringBuilder();
        foreach (var text in element.Descendants<Text>())
        {
            builder.Append(text.Text);
        }
        return builder.ToString().Trim();
    }

    private static string EscapeHtml(string text)
    {
        return text
            .Replace("&", "&amp;")
            .Replace("<", "&lt;")
            .Replace(">", "&gt;")
            .Replace("\"", "&quot;")
            .Replace("'", "&#39;");
    }

    private static string GetInlineStyles(RunProperties? rPr)
    {
        var styles = new List<string>();

        if (rPr == null)
            return string.Empty;

        var color = rPr.Color?.Val?.Value;
        if (!string.IsNullOrEmpty(color))
            styles.Add($"color: #{color}");

        var fontSize = rPr.FontSize?.Val;
        if (!string.IsNullOrEmpty(fontSize) && int.TryParse(fontSize, out int sizeValue))
            styles.Add($"font-size: {sizeValue / 2}pt");

        var fontSizeCs = rPr.FontSizeComplexScript?.Val;
        if (!string.IsNullOrEmpty(fontSizeCs) && int.TryParse(fontSizeCs, out int csValue))
            styles.Add($"font-size: {csValue / 2}pt");

        if (rPr.Bold?.Val != null && rPr.Bold.Val.Value)
            styles.Add("font-weight: bold");

        if (rPr.Italic?.Val != null && rPr.Italic.Val.Value)
            styles.Add("font-style: italic");

        var underlineType = rPr.Underline?.Val?.ToString();
        if (!string.IsNullOrEmpty(underlineType) && underlineType != "None")
        {
            string textDecoration = "underline";
            switch (underlineType)
            {
                case "Double": textDecoration = "underline double"; break;
                case "Dotted": textDecoration = "underline dotted"; break;
                case "Dash": textDecoration = "underline dashed"; break;
                case "DotDash": textDecoration = "underline dash-dot"; break;
                case "DotDotDash": textDecoration = "underline dot-dot-dash"; break;
                case "Wave": textDecoration = "underline wavy"; break;
            }
            styles.Add($"text-decoration: {textDecoration}");
        }

        if (rPr.Strike?.Val != null && rPr.Strike.Val.Value)
            styles.Add("text-decoration: line-through");

        var shading = rPr.Shading;
        if (shading != null)
        {
            var fillColor = shading.Fill?.ToString();
            if (!string.IsNullOrEmpty(fillColor) && fillColor != "auto")
                styles.Add($"background-color: #{fillColor}");
        }

        var highlightColor = rPr.Highlight?.ToString();
        if (!string.IsNullOrEmpty(highlightColor))
        {
            var highlightHex = GetHighlightHex(highlightColor);
            if (!string.IsNullOrEmpty(highlightHex))
            {
                if (!styles.Any(s => s.StartsWith("background-color")))
                    styles.Add($"background-color: {highlightHex}");
            }
        }

        var fontName = rPr.RunFonts?.Ascii?.ToString();
        if (string.IsNullOrEmpty(fontName))
            fontName = rPr.RunFonts?.EastAsia?.ToString();
        
        if (!string.IsNullOrEmpty(fontName))
            styles.Add($"font-family: \"{fontName}\"");

        return string.Join("; ", styles);
    }

    private static string? GetHighlightHex(string highlightIndex)
    {
        return highlightIndex.ToLowerInvariant() switch
        {
            "yellow" => "#ffff00", "green" => "#00ff00", "cyan" => "#00ffff",
            "pink" => "#ffc0cb", "magenta" => "#ff00ff", "blue" => "#0000ff",
            "red" => "#ff0000", "black" => "#000000", "white" => "#ffffff",
            "darkyellow" => "#cccc00", "darkgreen" => "#008000", "darkcyan" => "#008080",
            "darkred" => "#800000", "darkblue" => "#000080", "darkmagenta" => "#800080",
            "teal" => "#008080", "gray25" => "#cccccc", "gray50" => "#999999",
            "nil" or "auto" => null, _ => null
        };
    }

    private static string ProcessTable(Table table)
    {
        var html = new StringBuilder("<table style=\"border-collapse: collapse; width: 100%; margin: 1em 0;\">");
        bool isFirstRow = true;

        foreach (var row in table.Elements<TableRow>())
        {
            html.Append("<tr>");
            foreach (var cell in row.Elements<TableCell>())
            {
                var tagName = isFirstRow ? "th" : "td";
                var cellStyles = new List<string> { "border: 1px solid #ddd; padding: 8px;" };

                var shading = cell.Elements<Shading>().FirstOrDefault();
                if (shading != null)
                {
                    var fillColor = shading.Fill?.ToString();
                    if (!string.IsNullOrEmpty(fillColor) && fillColor != "auto")
                        cellStyles.Add($"background-color: #{fillColor}");
                }

                var cellText = GetText(cell);
                html.Append($"<{tagName} style=\"{string.Join("; ", cellStyles)}\">{EscapeHtml(cellText)}</{tagName}>");
            }
            html.Append("</tr>");
            isFirstRow = false;
        }

        html.Append("</table>");
        return html.ToString();
    }

    public async Task<string> ComputeChecksumAsync(Stream docxStream)
    {
        var memoryStream = new MemoryStream();
        await docxStream.CopyToAsync(memoryStream);
        memoryStream.Position = 0;

        using var md5 = MD5.Create();
        var hash = await md5.ComputeHashAsync(memoryStream);

        var builder = new StringBuilder();
        foreach (var b in hash)
            builder.Append(b.ToString("x2"));

        return builder.ToString();
    }
}