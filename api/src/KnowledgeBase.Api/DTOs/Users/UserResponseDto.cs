namespace KnowledgeBase.Api.DTOs.Users;

public class UserResponseDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public int TenantId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLogin { get; set; }

    public List<KnowledgeBase.Api.DTOs.Groups.GroupResponseDto> Groups { get; set; } = new();
}