using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using System.Text.Json;
using KnowledgeBase.Api.Models;

namespace KnowledgeBase.Api.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    // Tenants
    public DbSet<Tenant> Tenants => Set<Tenant>();

    // Organization Groups
    public DbSet<OrganizationGroup> OrganizationGroups => Set<OrganizationGroup>();

    // Users
    public DbSet<User> Users => Set<User>();

    // User-Groups Relationships
    public DbSet<UserGroup> UserGroups => Set<UserGroup>();

    // Articles
    public DbSet<Article> Articles => Set<Article>();

    // Article Versions
    public DbSet<ArticleVersion> ArticleVersions => Set<ArticleVersion>();

    // Group Permissions
    public DbSet<ArticleGroupPermission> ArticleGroupPermissions => Set<ArticleGroupPermission>();

    // User Permissions
    public DbSet<ArticleUserPermission> ArticleUserPermissions => Set<ArticleUserPermission>();

    // Tags
    public DbSet<Tag> Tags => Set<Tag>();

    // Article-Tag Relationships
    public DbSet<ArticleTag> ArticleTags => Set<ArticleTag>();

    // Activity Logs
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();

    // HTML Generation Queue
    public DbSet<HtmlGenerationQueue> HtmlGenerationQueues => Set<HtmlGenerationQueue>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ArticleTag uses a composite primary key (article_id, tag_id)
        modelBuilder.Entity<ArticleTag>()
            .HasKey(at => new { at.ArticleId, at.TagId });

        // Configure JSONB columns for PostgreSQL
        // These properties should be stored as JSONB in the database
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var property in entityType.GetProperties())
            {
                if (property.ClrType == typeof(string) &&
                    (property.Name.Equals("Settings") || 
                     property.Name.Equals("Metadata")))
                {
                    property.SetValueConverter(new ValueConverter<string, string>(
                        v => JsonSerializer.Serialize(v, JsonOptions),
                        v => string.IsNullOrEmpty(v) ? "{}" : JsonSerializer.Deserialize<object>(v, JsonOptions) != null ? v : "{}"
                    ));
                    property.SetColumnType("jsonb");
                }
            }
        }
    }
    
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = false,
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower
    };
}