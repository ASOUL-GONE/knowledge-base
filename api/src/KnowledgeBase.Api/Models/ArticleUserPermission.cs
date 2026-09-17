using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KnowledgeBase.Api.Models;

public class ArticleUserPermission
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [Column("article_id")]
    public int ArticleId { get; set; }

    [Required]
    [Column("user_id")]
    public int UserId { get; set; }

    [Column("permission_level")]
    public string? PermissionLevel { get; set; }

    [Column("granted_by")]
    public int? GrantedBy { get; set; }

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey("ArticleId")]
    public virtual Article Article { get; set; } = null!;

    [ForeignKey("UserId")]
    public virtual User User { get; set; } = null!;

    [ForeignKey("GrantedBy")]
    public virtual User? GrantedByUser { get; set; }
}