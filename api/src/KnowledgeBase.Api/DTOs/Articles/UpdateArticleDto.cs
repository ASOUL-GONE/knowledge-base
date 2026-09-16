using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Articles;

public class UpdateArticleDto
{
    [MinLength(3), MaxLength(500)]
    public string? Title { get; set; }

    [MaxLength(500)]
    public string? Slug { get; set; }

    [MaxLength(50)]
    public string? ContentType { get; set; }

    public string? Category { get; set; }

    public string? Summary { get; set; }

    public string? Status { get; set; } // draft/published/archived
}