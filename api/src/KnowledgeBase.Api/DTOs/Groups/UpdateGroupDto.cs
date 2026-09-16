namespace KnowledgeBase.Api.DTOs.Groups;

public class UpdateGroupDto
{
    public string? Name { get; set; }

    public int? ParentGroupId { get; set; }

    public string? MetadataJson { get; set; }
}