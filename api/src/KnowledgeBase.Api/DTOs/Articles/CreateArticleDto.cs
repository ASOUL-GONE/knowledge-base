using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Articles;

public class CreateArticleDto
{
    [Required, MinLength(3), MaxLength(500)]
    public string Title { get; set; } = string.Empty;

    [Required, MinLength(1), MaxLength(500)]
    public string Slug { get; set; } = string.Empty;

    [MaxLength(50)]
    public string ContentType { get; set; } = "docx";

    public string? Category { get; set; }

    public string? Summary { get; set; }

    public int? GroupId { get; set; }
}