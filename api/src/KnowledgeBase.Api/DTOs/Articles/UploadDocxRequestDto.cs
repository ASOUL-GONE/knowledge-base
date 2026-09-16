using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Articles;

public class UploadDocxRequestDto
{
    [Required]
    public int ArticleId { get; set; }

    [Required]
    public IFormFile DocumentFile { get; set; } = null!;
}