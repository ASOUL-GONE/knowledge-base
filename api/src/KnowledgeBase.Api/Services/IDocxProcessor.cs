namespace KnowledgeBase.Api.Services;

public interface IDocxProcessor
{
    /// <summary>Extracts HTML content from a DOCX file.</summary>
    Task<string> ExtractHtmlFromDocxAsync(Stream docxStream, string fileName);
    
    /// <summary>Computes MD5 checksum of a DOCX file.</summary>
    Task<string> ComputeChecksumAsync(Stream docxStream);
    Task<string> ExtractHtmlWithImagesAsync(Stream docxStream, string fileName, int articleId);
}