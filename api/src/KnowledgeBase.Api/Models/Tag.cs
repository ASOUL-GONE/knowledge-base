using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class Tag
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;
    
    [Required]
    [StringLength(100)]
    public string Slug { get; set; } = string.Empty;
    
    public string? Color { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual ICollection<ArticleTag> ArticleTags { get; set; } = [];
}