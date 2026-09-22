using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Services;

public class PermissionService : IPermissionService
{
    public async Task<bool> CanGroupAccessArticleAsync(
        ApplicationDbContext context, 
        int articleId, 
        int groupId)
    {
        var permission = await context.ArticleGroupPermissions
            .FirstOrDefaultAsync(gp => gp.ArticleId == articleId && gp.GroupId == groupId);

        if (permission == null) return false;

        return permission.PermissionLevel == "view" || 
            permission.PermissionLevel == "edit" || 
            permission.PermissionLevel == "admin";
    }
    public IQueryable<Article> GetVisibleArticlesForUser(
        ApplicationDbContext context, 
        int tenantId, 
        int? userId = null)
    {
        if (userId == null)
        {
            return context.Articles.Where(a => false);
        }

        var userGroups = context.UserGroups
            .Where(ug => ug.UserId == userId.Value)
            .Select(ug => ug.GroupId);

        var visibleArticles = context.Articles
            .Where(a => 
                a.TenantId == tenantId &&
                !a.IsDeleted &&
                (
                    // Direct user permission with any level
                    a.UserPermissions.Any(up => up.UserId == userId.Value) ||
                    
                    // Group permission with "view" or higher
                    a.GroupPermissions.Any(gp => 
                        userGroups.Contains(gp.GroupId) && 
                        gp.PermissionLevel != null && 
                        (gp.PermissionLevel == "view" || gp.PermissionLevel == "edit" || gp.PermissionLevel == "admin"))
                ));

        return visibleArticles;
    }

    public async Task<bool> CanAccessArticleAsync(
        ApplicationDbContext context, 
        int articleId, 
        int tenantId, 
        int userId)
    {
        var userGroups = await context.UserGroups
            .Where(ug => ug.UserId == userId)
            .Select(ug => ug.GroupId)
            .ToListAsync();

        var article = await context.Articles
            .Include(a => a.UserPermissions)
            .Include(a => a.GroupPermissions)
            .FirstOrDefaultAsync(a => a.Id == articleId && a.TenantId == tenantId);

        if (article == null || article.IsDeleted) return false;

        // Check direct user permission
        if (article.UserPermissions.Any(up => up.UserId == userId))
            return true;

        // Check group permissions
        var hasGroupPermission = article.GroupPermissions.Any(gp => 
            userGroups.Contains(gp.GroupId) && 
            gp.PermissionLevel != null && 
            (gp.PermissionLevel == "view" || gp.PermissionLevel == "edit" || gp.PermissionLevel == "admin"));

        return hasGroupPermission;
    }
}