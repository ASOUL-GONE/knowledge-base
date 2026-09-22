using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KnowledgeBase.Api.Models;

public class ArticleVersion
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public int Version { get; set; }
    public string? Title { get; set; }
    public string? ContentType { get; set; }
    public string? DocxFilePath { get; set; }
    public string? HtmlContent { get; set; }
    public string? DocxChecksum { get; set; }
    public string? HtmlChecksum { get; set; }
    public int? ChangedBy { get; set; }
    public string? ChangeMessage { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual Article Article { get; set; } = null!;
    [ForeignKey("ChangedBy")]
    public virtual User? ChangedByUser { get; set; }
}