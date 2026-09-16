using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using System.Security.Cryptography;
using System.Text;

namespace KnowledgeBase.Api.Services;

public class DocxProcessor : IDocxProcessor
{
    private readonly ILogger<DocxProcessor> _logger;

    public DocxProcessor(ILogger<DocxProcessor> logger)
    {
        _logger = logger;
    }

    public async Task<string> ExtractHtmlFromDocxAsync(Stream docxStream, string fileName)
    {
        try
        {
            // Clone the stream because we'll seek through it
            var memoryStream = new MemoryStream();
            await docxStream.CopyToAsync(memoryStream);
            memoryStream.Position = 0;

            using var document = WordprocessingDocument.Open(memoryStream, false);
            var mainDocPart = document.MainDocumentPart;
            
            if (mainDocPart == null || mainDocPart.Document == null)
            {
                _logger.LogWarning("Invalid DOCX file: no body found in {FileName}", fileName);
                return "<p>[Unable to read document content]</p>";
            }

            var body = mainDocPart.Document.Body;
            if (body == null)
            {
                _logger.LogWarning("Invalid DOCX file: no body found in {FileName}", fileName);
                return "<p>[Unable to read document content]</p>";
            }

            var htmlBuilder = new StringBuilder();
            htmlBuilder.AppendLine("<div class=\"article-content\">");

            foreach (var element in body.Elements())
            {
                switch (element)
                {
                    case Paragraph para:
                        // Check if paragraph has heading style
                        var headingLevel = GetHeadingLevel(para);
                        if (headingLevel.HasValue)
                        {
                            var text = GetText(para);
                            htmlBuilder.AppendLine($"<h{headingLevel}>{EscapeHtml(text)}</h{headingLevel}>");
                        }
                        else
                        {
                            htmlBuilder.AppendLine(ProcessParagraph(para));
                        }
                        break;

                    case Table table:
                        htmlBuilder.AppendLine(ProcessTable(table));
                        break;

                    default:
                        // Ignore unknown elements
                        break;
                }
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

    private static int? GetHeadingLevel(Paragraph paragraph)
    {
        var style = paragraph.Elements<ParagraphStyleId>().FirstOrDefault()?.Val?.Value;
        
        return style switch
        {
            "Heading1" => 1,
            "Heading2" => 2,
            "Heading3" => 3,
            "Heading4" => 4,
            "Heading5" => 5,
            "Heading6" => 6,
            _ => null
        };
    }

    private static string ProcessParagraph(Paragraph paragraph)
    {
        var text = GetText(paragraph);
        
        if (string.IsNullOrWhiteSpace(text))
            return "<p><br/></p>";

        return $"<p>{EscapeHtml(text)}</p>";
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

    private static string ProcessTable(Table table)
    {
        var html = new StringBuilder("<table>");

        foreach (TableRow row in table.Elements<TableRow>())
        {
            html.Append("<tr>");
            foreach (TableCell cell in row.Elements<TableCell>())
            {
                var cellText = GetText(cell);
                html.Append($"<td>{EscapeHtml(cellText)}</td>");
            }
            html.Append("</tr>");
        }

        html.Append("</table>");
        return html.ToString();
    }

    public async Task<string> ComputeChecksumAsync(Stream docxStream)
    {
        // Clone the stream for checksum computation
        var memoryStream = new MemoryStream();
        await docxStream.CopyToAsync(memoryStream);
        memoryStream.Position = 0;

        using var md5 = MD5.Create();
        var hash = await md5.ComputeHashAsync(memoryStream);

        var builder = new StringBuilder();
        foreach (var b in hash)
        {
            builder.Append(b.ToString("x2"));
        }

        return builder.ToString();
    }
}