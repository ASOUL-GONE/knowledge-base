using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class ActivityLog
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public int? UserId { get; set; }
    
    [Required]
    [StringLength(100)]
    public string Action { get; set; } = string.Empty;
    
    public string? ResourceType { get; set; }
    public int? ResourceId { get; set; }
    public string? OldValues { get; set; }
    public string? NewValues { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual User? User { get; set; }
}