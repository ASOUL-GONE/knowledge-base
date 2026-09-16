namespace KnowledgeBase.Api.DTOs.Groups;

public class GroupResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int TenantId { get; set; }
    public int? ParentGroupId { get; set; }
    public string? MetadataJson { get; set; } // Keep as string
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}