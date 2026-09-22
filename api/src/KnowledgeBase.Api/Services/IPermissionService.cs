using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Services;

public interface IPermissionService
{
    /// <summary>Returns all articles visible to a user (by tenant + group/user permissions).</summary>
    IQueryable<Article> GetVisibleArticlesForUser(ApplicationDbContext context, int tenantId, int? userId = null);
    
    /// <summary>Checks if a user can access a specific article.</summary>
    Task<bool> CanAccessArticleAsync(ApplicationDbContext context, int articleId, int tenantId, int userId);
    Task<bool> CanGroupAccessArticleAsync(ApplicationDbContext context, int articleId, int groupId);
}