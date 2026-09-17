namespace KnowledgeBase.Api.DTOs.Articles;

public class ArticleResponseDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int Version { get; set; }
    public int ViewCount { get; set; }
    public int TenantId { get; set; }
    public int? AuthorId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime? HtmlLastGeneratedAt { get; set; }
    public string? HtmlContentCache { get; set; }
    public bool IsDeleted { get; set; }
    public string[]? Tags { get; set; }
}