namespace KnowledgeBase.Api.DTOs.Groups;

public class AssignUserToGroupDto
{
    public int UserId { get; set; }
    public string? MetadataJson { get; set; } // Keep as string
}