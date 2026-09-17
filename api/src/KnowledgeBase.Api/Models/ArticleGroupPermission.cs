using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KnowledgeBase.Api.Models;

public class ArticleGroupPermission
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [Column("article_id")]
    public int ArticleId { get; set; }

    [Required]
    [Column("group_id")]
    public int GroupId { get; set; }

    [Column("permission_level")]
    public string? PermissionLevel { get; set; } // "view", "edit", "admin"

    [Column("inherited_from_group_id")]
    public int? InheritedFromGroupId { get; set; }

    [Column("granted_by")]
    public int? GrantedBy { get; set; }

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey("ArticleId")]
    public virtual Article Article { get; set; } = null!;

    [ForeignKey("GroupId")]
    public virtual OrganizationGroup Group { get; set; } = null!;

    [ForeignKey("InheritedFromGroupId")]
    public virtual OrganizationGroup? InheritedFromGroup { get; set; }

    [ForeignKey("GrantedBy")]
    public virtual User? GrantedByUser { get; set; }
}