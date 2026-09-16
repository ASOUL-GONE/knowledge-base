using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Groups;

public class CreateGroupDto
{
    [Required, MinLength(2), MaxLength(255)]
    public string Name { get; set; } = string.Empty;

    public int? ParentGroupId { get; set; }

    public string? MetadataJson { get; set; } // Keep as string for jsonb
}