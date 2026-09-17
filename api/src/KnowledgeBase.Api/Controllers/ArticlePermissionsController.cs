using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Articles;
using KnowledgeBase.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Controllers;

[ApiController]
[Route("api/articles/{articleId}/permissions")]
[Authorize(Roles = "admin,global_admin")]
public class ArticlePermissionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<ArticlePermissionsController> _logger;

    public ArticlePermissionsController(
        ApplicationDbContext context,
        ILogger<ArticlePermissionsController> logger)
    {
        _context = context;
        _logger = logger;
    }

    private int CurrentTenantId =>
        int.Parse(User.FindFirst("tenantId")!.Value);

    // ADD THIS LINE:
    private int CurrentUserId =>
        int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<ActionResult> GetPermissions(int articleId)
    {
        var article = await _context.Articles
            .Include(a => a.GroupPermissions)
                .ThenInclude(gp => gp.Group)
            .Include(a => a.UserPermissions)
                .ThenInclude(up => up.User)
            .FirstOrDefaultAsync(a => 
                a.Id == articleId && 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted);

        if (article == null) return NotFound();

        var dto = new
        {
            article.Id,
            article.Title,
            GroupPermissions = article.GroupPermissions.Select(gp => new GroupPermissionInfoDto
            {
                GroupId = gp.GroupId,
                GroupName = gp.Group?.Name ?? "Unknown",
                PermissionLevel = gp.PermissionLevel,
                InheritedFromGroupId = gp.InheritedFromGroupId,
                GrantedAt = gp.CreatedAt
            }).ToList(),
            UserPermissions = article.UserPermissions.Select(up => new UserPermissionInfoDto
            {
                UserId = up.UserId,
                UserName = up.User?.Name ?? "Unknown",
                PermissionLevel = up.PermissionLevel,
                GrantedAt = up.CreatedAt
            }).ToList()
        };

        return Ok(dto);
    }

    [HttpPost("groups")]
    public async Task<IActionResult> AssignGroupPermission([FromBody] AssignGroupPermissionDto dto)
    {
        var articleExists = await _context.Articles
            .AnyAsync(a => a.Id == dto.ArticleId && a.TenantId == CurrentTenantId && !a.IsDeleted);

        if (!articleExists) return NotFound(new { message = "Article not found." });

        var groupExists = await _context.OrganizationGroups
            .AnyAsync(g => g.Id == dto.GroupId && g.TenantId == CurrentTenantId);

        if (!groupExists) return BadRequest(new { message = "Group not found in your tenant." });

        var existing = await _context.ArticleGroupPermissions
            .AnyAsync(gp => gp.ArticleId == dto.ArticleId && gp.GroupId == dto.GroupId);

        if (existing) return Conflict(new { message = "Permission already assigned to this group." });

        var permission = new ArticleGroupPermission
        {
            ArticleId = dto.ArticleId,
            GroupId = dto.GroupId,
            PermissionLevel = dto.PermissionLevel,
            InheritedFromGroupId = dto.InheritedFromGroupId,
            GrantedBy = CurrentUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.ArticleGroupPermissions.Add(permission);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("groups/{groupId}")]
    public async Task<IActionResult> RemoveGroupPermission(int articleId, int groupId)
    {
        var permission = await _context.ArticleGroupPermissions
            .FirstOrDefaultAsync(gp => gp.ArticleId == articleId && gp.GroupId == groupId);

        if (permission == null) return NotFound();

        _context.ArticleGroupPermissions.Remove(permission);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("users")]
    public async Task<IActionResult> AssignUserPermission([FromBody] AssignUserPermissionDto dto)
    {
        var articleExists = await _context.Articles
            .AnyAsync(a => a.Id == dto.ArticleId && a.TenantId == CurrentTenantId && !a.IsDeleted);

        if (!articleExists) return NotFound(new { message = "Article not found." });

        var userExists = await _context.Users
            .AnyAsync(u => u.Id == dto.UserId && u.TenantId == CurrentTenantId);

        if (!userExists) return BadRequest(new { message = "User not found in your tenant." });

        var existing = await _context.ArticleUserPermissions
            .AnyAsync(up => up.ArticleId == dto.ArticleId && up.UserId == dto.UserId);

        if (existing) return Conflict(new { message = "Permission already assigned to this user." });

        var permission = new ArticleUserPermission
        {
            ArticleId = dto.ArticleId,
            UserId = dto.UserId,
            PermissionLevel = dto.PermissionLevel,
            GrantedBy = CurrentUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.ArticleUserPermissions.Add(permission);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("users/{userId}")]
    public async Task<IActionResult> RemoveUserPermission(int articleId, int userId)
    {
        var permission = await _context.ArticleUserPermissions
            .FirstOrDefaultAsync(up => up.ArticleId == articleId && up.UserId == userId);

        if (permission == null) return NotFound();

        _context.ArticleUserPermissions.Remove(permission);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}