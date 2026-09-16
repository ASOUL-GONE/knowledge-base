namespace KnowledgeBase.Api.DTOs.Groups;

public class GroupTreeNodeDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int? ParentGroupId { get; set; }
    public string? MetadataJson { get; set; }
    public List<GroupTreeNodeDto> Children { get; set; } = new();
}