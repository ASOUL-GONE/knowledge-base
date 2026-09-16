using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class ArticleGroupPermission
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public int GroupId { get; set; }
    public string PermissionLevel { get; set; } = "view";
    public int? InheritedFromGroupId { get; set; }
    public int? GrantedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual Article Article { get; set; } = null!;
    public virtual OrganizationGroup Group { get; set; } = null!;
}