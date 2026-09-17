namespace KnowledgeBase.Api.DTOs.Articles;

public class ArticleWithPermissionsDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public List<GroupPermissionInfoDto> GroupPermissions { get; set; } = new();
    public List<UserPermissionInfoDto> UserPermissions { get; set; } = new();
}

public class GroupPermissionInfoDto
{
    public int GroupId { get; set; }
    public string GroupName { get; set; } = string.Empty;
    public string? PermissionLevel { get; set; }
    public int? InheritedFromGroupId { get; set; }
    public DateTime GrantedAt { get; set; }
}

public class UserPermissionInfoDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? PermissionLevel { get; set; }
    public DateTime GrantedAt { get; set; }
}