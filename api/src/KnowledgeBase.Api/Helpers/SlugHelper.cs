using System.Text;
using System.Text.RegularExpressions;
using KnowledgeBase.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Helpers;

public static class SlugHelper
{
    public static string Generate(string name)
    {
        return Regex
            .Replace(name.ToLower(), @"[^a-z0-9\s-]", "")  // Remove special chars
            .Replace(@"[\s]+", "-")                      // Spaces to dashes
            .Trim('-');
    }

    public static async Task<string> GenerateUniqueAsync(
        ApplicationDbContext context,
        string name,
        int tenantId,
        int? excludeGroupId = null)
    {
        var baseSlug = Generate(name);
        var slug = baseSlug;
        var counter = 1;

        // Keep trying until we find a unique slug for this tenant
        while (await context.OrganizationGroups
            .AnyAsync(g => g.TenantId == tenantId && g.Slug == slug
                         && (excludeGroupId == null || g.Id != excludeGroupId)))
        {
            slug = $"{baseSlug}-{counter}";
            counter++;
        }

        return slug;
    }
}