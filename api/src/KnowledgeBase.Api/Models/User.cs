using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class User
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    
    [Required]
    [EmailAddress]
    [StringLength(255)]
    public string Email { get; set; } = string.Empty;
    
    [Required]
    [StringLength(255)]
    public string Name { get; set; } = string.Empty;
    
    [StringLength(255)]
    public string? PasswordHash { get; set; }
    
    public string? ExternalId { get; set; }
    public string AuthProvider { get; set; } = "local";
    public string Role { get; set; } = "user";
    public bool IsActive { get; set; } = true;
    public DateTime? LastLogin { get; set; }
    public string Settings { get; set; } = "{}";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual ICollection<UserGroup> UserGroups { get; set; } = [];
    public virtual ICollection<Article> WrittenArticles { get; set; } = [];
}