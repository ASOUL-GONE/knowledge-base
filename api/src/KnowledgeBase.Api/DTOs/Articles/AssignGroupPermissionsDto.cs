using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Articles;

public class AssignGroupPermissionDto
{
    [Required]
    public int ArticleId { get; set; }

    [Required]
    public int GroupId { get; set; }

    [Required]
    [RegularExpression("^(view|edit|admin)$", ErrorMessage = "Must be 'view', 'edit', or 'admin'")]
    public string PermissionLevel { get; set; } = "view";

    public int? InheritedFromGroupId { get; set; }
}