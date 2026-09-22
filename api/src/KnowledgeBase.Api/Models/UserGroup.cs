using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.Models;

public class UserGroup
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int GroupId { get; set; }
    public bool IsPrimary { get; set; }
    public string Metadata { get; set; } = "{}";  // Keep as STRING

    public User User { get; set; } = null!;
    public OrganizationGroup Group { get; set; } = null!;
}