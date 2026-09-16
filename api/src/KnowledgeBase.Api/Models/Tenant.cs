using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class Tenant
{
    public int Id { get; set; }
    
    [Required]
    [StringLength(255)]
    public string Name { get; set; } = string.Empty;
    
    [Required]
    [StringLength(100)]
    public string Slug { get; set; } = string.Empty;
    
    [StringLength(50)]
    public string SubscriptionTier { get; set; } = "free";
    
    public int MaxUsers { get; set; } = 10;
    public int MaxStorageMb { get; set; } = 1024;
    public bool IsActive { get; set; } = true;
    public string Settings { get; set; } = "{}";
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual ICollection<User> Users { get; set; } = [];
    public virtual ICollection<OrganizationGroup> OrganizationGroups { get; set; } = [];
}