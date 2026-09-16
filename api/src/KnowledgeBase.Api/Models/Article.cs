using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class Article
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    
    [Required]
    [StringLength(500)]
    public string Title { get; set; } = string.Empty;
    
    [Required]
    [StringLength(500)]
    public string Slug { get; set; } = string.Empty;
    
    [StringLength(50)]
    public string ContentType { get; set; } = "docx";
    
    public string? DocxFilePath { get; set; }
    public string? HtmlContentCache { get; set; }
    public string? DocxChecksum { get; set; }
    public string? HtmlChecksum { get; set; }
    public int? AuthorId { get; set; }
    public string? Category { get; set; }
    public string? Summary { get; set; }
    public string Status { get; set; } = "draft";
    public int Version { get; set; } = 1;
    public int ViewCount { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? SoftDeletedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PublishedAt { get; set; }
    public DateTime? HtmlLastGeneratedAt { get; set; }
    
    // Navigation
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual User? Author { get; set; }
    public virtual ICollection<ArticleVersion> Versions { get; set; } = [];
    public virtual ICollection<ArticleGroupPermission> GroupPermissions { get; set; } = [];
    public virtual ICollection<ArticleUserPermission> UserPermissions { get; set; } = [];
    public virtual ICollection<ArticleTag> ArticleTags { get; set; } = [];
}