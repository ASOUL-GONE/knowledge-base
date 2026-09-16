using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class ArticleUserPermission
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public int UserId { get; set; }
    public string PermissionLevel { get; set; } = "view";
    public int? GrantedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual Article Article { get; set; } = null!;
    public virtual User User { get; set; } = null!;
}