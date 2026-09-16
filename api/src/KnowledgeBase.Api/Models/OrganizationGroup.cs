using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class OrganizationGroup
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int? ParentGroupId { get; set; }
    public string Metadata { get; set; } = "{}";  // Keep as STRING, not Dictionary
    public string? Slug { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public Tenant Tenant { get; set; } = null!;
    public OrganizationGroup? ParentGroup { get; set; }
    public ICollection<OrganizationGroup> Children { get; set; } = new List<OrganizationGroup>();
    public ICollection<UserGroup> UserGroups { get; set; } = new List<UserGroup>();
}