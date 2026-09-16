using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class HtmlGenerationQueue
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public string? DocxFilePath { get; set; }
    public string Status { get; set; } = "pending";
    public int Priority { get; set; }
    public int Attempts { get; set; }
    public DateTime? LastAttemptAt { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
    
    // Navigation
    public virtual Article Article { get; set; } = null!;
}