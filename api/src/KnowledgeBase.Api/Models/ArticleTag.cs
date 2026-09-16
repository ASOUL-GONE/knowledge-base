using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class ArticleTag
{
    public int ArticleId { get; set; }
    public int TagId { get; set; }
    
    // Navigation
    public virtual Article Article { get; set; } = null!;
    public virtual Tag Tag { get; set; } = null!;
}