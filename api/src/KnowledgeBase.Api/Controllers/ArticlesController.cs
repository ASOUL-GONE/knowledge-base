using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Articles;
using KnowledgeBase.Api.Models;
using KnowledgeBase.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "user,admin,global_admin")]
public class ArticlesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IFileStorageService _fileStorage;
    private readonly IDocxProcessor _docxProcessor;
    private readonly ILogger<ArticlesController> _logger;
    private readonly IPermissionService _permissionService;

    public ArticlesController(
        ApplicationDbContext context,
        IFileStorageService fileStorage,
        IDocxProcessor docxProcessor,
        IPermissionService permissionService,
        ILogger<ArticlesController> logger)
    {
        _context = context;
        _fileStorage = fileStorage;
        _docxProcessor = docxProcessor;
        _permissionService = permissionService;
        _logger = logger;
    }

    private int CurrentTenantId =>
        int.Parse(User.FindFirst("tenantId")!.Value);

    private int CurrentUserId =>
        int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);

    // GET: api/articles/by-group/{groupId}
    [HttpGet("by-group/{groupId}")]
    [Authorize(Roles = "admin,global_admin")]
    public async Task<ActionResult<List<ArticleResponseDto>>> GetArticlesByGroup(int groupId)
    {
        // Verify group exists and belongs to tenant
        var groupExists = await _context.OrganizationGroups
            .AnyAsync(g => g.Id == groupId && g.TenantId == CurrentTenantId);
        
        if (!groupExists) return NotFound("Group not found in your tenant.");

        // Get articles where this group has permission (view, edit, or admin)
        var articles = await _context.Articles
            .Include(a => a.Author)
            .Include(a => a.UserPermissions)
            .Include(a => a.GroupPermissions)
            .Where(a => 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted &&
                a.GroupPermissions.Any(gp => gp.GroupId == groupId))
            .OrderByDescending(a => a.UpdatedAt)
            .ToListAsync();

        return Ok(articles.Select(ToDto).ToList());
    }

    // GET: api/articles
    [HttpGet]
    public async Task<ActionResult<List<ArticleResponseDto>>> GetArticles(string? status, string? category)
    {
        // Start with user's visible articles
        var currentUserId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value!);
        
        var query = _permissionService.GetVisibleArticlesForUser(_context, CurrentTenantId, currentUserId)
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
        {
            query = query.Where(a => a.Status == status.ToLower());
        }

        if (!string.IsNullOrEmpty(category))
        {
            query = query.Where(a => a.Category == category);
        }

        var articles = await query
            .OrderByDescending(a => a.UpdatedAt)
            .ToListAsync();

        return Ok(articles.Select(ToDto).ToList());
    }

    // GET: api/articles/5
    [HttpGet("{id}")]
    public async Task<ActionResult<ArticleResponseDto>> GetArticle(int id)
    {
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.Id == id && 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted);

        if (article == null) return NotFound();

        // Increment view count
        article.ViewCount++;
        await _context.SaveChangesAsync();

        return Ok(ToDto(article));
    }

    // GET: api/articles/by-slug/{slug}
    [HttpGet("by-slug/{slug}")]
    public async Task<ActionResult<ArticleResponseDto>> GetArticleBySlug(string slug)
    {
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.TenantId == CurrentTenantId && 
                a.Slug.ToLower() == slug.ToLower() && 
                !a.IsDeleted);

        if (article == null) return NotFound();

        // Increment view count
        article.ViewCount++;
        await _context.SaveChangesAsync();

        return Ok(ToDto(article));
    }

    // PUT: api/articles/5
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateArticle(int id, UpdateArticleDto dto)
    {
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.Id == id && 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted);

        if (article == null) return NotFound();

        // Validate slug uniqueness if changed
        if (dto.Slug != null && dto.Slug.ToLower() != article.Slug.ToLower())
        {
            var slugExists = await _context.Articles
                .AnyAsync(a => 
                    a.TenantId == CurrentTenantId && 
                    a.Slug.ToLower() == dto.Slug.ToLower() && 
                    !a.IsDeleted);

            if (slugExists)
                return Conflict(new { message = "Another article already has this slug." });

            article.Slug = dto.Slug.Trim().ToLower();
        }

        if (dto.Title != null) article.Title = dto.Title.Trim();
        if (dto.ContentType != null) article.ContentType = dto.ContentType;
        if (dto.Category != null) article.Category = dto.Category.Trim();
        if (dto.Summary != null) article.Summary = dto.Summary.Trim();
        
        article.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/articles/5 (soft delete)
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteArticle(int id)
    {
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.Id == id && 
                a.TenantId == CurrentTenantId);

        if (article == null) return NotFound();

        // Soft delete
        article.IsDeleted = true;
        article.SoftDeletedAt = DateTime.UtcNow;
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    // PATCH: api/articles/{id}/publish (approve draft)
    [HttpPatch("{id}/publish")]
    [Authorize(Roles = "admin,global_admin")]
    public async Task<IActionResult> PublishArticle(int id)
    {
        var article = await _context.Articles
            .Include(a => a.GroupPermissions)
            .FirstOrDefaultAsync(a => 
                a.Id == id && 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted &&
                a.Status == "draft");

        if (article == null) return NotFound();

        // Verify user's group has permission on this article
        var userGroups = await _context.UserGroups
            .Where(ug => ug.UserId == CurrentUserId)
            .Select(ug => ug.GroupId)
            .ToListAsync();

        var hasPermission = article.GroupPermissions.Any(gp => userGroups.Contains(gp.GroupId));
        var isGlobalAdmin = User.IsInRole("global_admin");

        if (!hasPermission && !isGlobalAdmin)
            return Forbid("You don't have permission to publish this article.");

        // Approve the article
        article.Status = "published";
        article.PublishedAt = DateTime.UtcNow;
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    // PATCH: api/articles/5/restore (restore soft-deleted article)
    [HttpPatch("{id}/restore")]
    public async Task<IActionResult> RestoreArticle(int id)
    {
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.Id == id && 
                a.TenantId == CurrentTenantId && 
                a.IsDeleted);

        if (article == null) return NotFound();

        article.IsDeleted = false;
        article.SoftDeletedAt = null;
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    // POST: api/articles/{articleId}/upload
    [HttpPost("{articleId}/upload")]
    [Authorize(Roles = "user,admin,global_admin")]
    public async Task<ActionResult<ArticleResponseDto>> UploadDocument(
        [FromRoute] int articleId,
        [FromForm] IFormFile documentFile)
    {
        // Validate file
        if (documentFile == null || documentFile.Length == 0)
            return BadRequest(new { message = "No file uploaded." });

        if (!Path.GetExtension(documentFile.FileName).Equals(".docx", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "Only .docx files are allowed." });

        if (documentFile.Length > 10_485_760)
            return BadRequest(new { message = "File size exceeds 10MB limit." });

        // Get the article (NO LONGER NEEDED IN FORM DATA!)
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.Id == articleId && 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted);

        if (article == null) return NotFound($"Article {articleId} not found");

        // Save file first
        var fileName = $"{Guid.NewGuid()}_{documentFile.FileName}";
        var relativePath = await _fileStorage.SaveFileAsync(documentFile, $"articles/{articleId}", fileName);
        
        var filePath = Path.Combine(Directory.GetCurrentDirectory(), "..", "uploads", relativePath);
        
        using var fileStream = new FileStream(filePath, FileMode.Open, FileAccess.Read);
        var checksum = await _docxProcessor.ComputeChecksumAsync(fileStream);
        fileStream.Position = 0; // Reset stream for HTML extraction

        // Process DOCX to HTML
        if (article.DocxChecksum != checksum)
        {
            var html = await _docxProcessor.ExtractHtmlFromDocxAsync(fileStream, documentFile.FileName);
            
            _logger.LogInformation("HTML extracted: {Length} characters", html.Length);

            article.HtmlContentCache = html;
            article.HtmlLastGeneratedAt = DateTime.UtcNow;
        }

        // Update article with file info and checksum
        article.DocxFilePath = relativePath;
        article.DocxChecksum = checksum;
        article.ContentType = "docx";
        article.UpdatedAt = DateTime.UtcNow;

        // Archive old version if exists
        if (!string.IsNullOrEmpty(article.DocxChecksum))
        {
            await _context.ArticleVersions.AddAsync(new ArticleVersion
            {
                ArticleId = article.Id,
                Version = article.Version,
                Title = article.Title,
                DocxFilePath = article.DocxFilePath,
                DocxChecksum = article.DocxChecksum,
                ChangedBy = CurrentUserId,
                ChangeMessage = "Document updated",
                CreatedAt = DateTime.UtcNow
            });
            
            article.Version++;
        }

        await _context.SaveChangesAsync();

        return Ok(ToDto(article));
    }

    // POST: api/articles
    [HttpPost]
    public async Task<ActionResult<ArticleResponseDto>> CreateArticle(CreateArticleDto dto)
    {
        // Validate group if provided
        if (dto.GroupId.HasValue)
        {
            var groupExists = await _context.OrganizationGroups
                .AnyAsync(g => g.Id == dto.GroupId && g.TenantId == CurrentTenantId);
            
            if (!groupExists) return BadRequest("Group not found in your tenant.");
        }

        // Validate slug uniqueness
        var slugExists = await _context.Articles
            .AnyAsync(a => 
                a.TenantId == CurrentTenantId && 
                a.Slug.ToLower() == dto.Slug.ToLower() && 
                !a.IsDeleted);

        if (slugExists)
            return Conflict(new { message = "An article with this slug already exists." });

        var article = new Article
        {
            TenantId = CurrentTenantId,
            Title = dto.Title.Trim(),
            Slug = dto.Slug.Trim().ToLower(),
            ContentType = dto.ContentType ?? "docx",
            Category = dto.Category?.Trim(),
            Summary = dto.Summary?.Trim(),
            Status = "draft",
            Version = 1,
            AuthorId = CurrentUserId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Articles.Add(article);
        await _context.SaveChangesAsync();

        if (dto.GroupId.HasValue)
        {
            _context.ArticleGroupPermissions.Add(new ArticleGroupPermission
            {
                ArticleId = article.Id,
                GroupId = dto.GroupId.Value,
                PermissionLevel = "admin",  // Creator gets admin access
                GrantedBy = CurrentUserId,
                CreatedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
        }

        return CreatedAtAction(nameof(GetArticle), new { id = article.Id }, ToDto(article));
    }

    // DELETE: api/articles/{id}/document
    [HttpDelete("{id}/document")]
    [Authorize(Roles = "admin,global_admin")]
    public async Task<IActionResult> DeleteDocument(int id)
    {
        var article = await _context.Articles
            .FirstOrDefaultAsync(a => 
                a.Id == id && 
                a.TenantId == CurrentTenantId);

        if (article == null) return NotFound();

        // Delete the file from disk
        if (!string.IsNullOrEmpty(article.DocxFilePath))
        {
            await _fileStorage.DeleteFileAsync(article.DocxFilePath);
        }

        // Clear article file fields
        article.DocxFilePath = null;
        article.DocxChecksum = null;
        article.HtmlContentCache = null;
        article.HtmlLastGeneratedAt = null;
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    #region Helpers

    private async Task<string> ProcessDocxFileAsync(int articleId, IFormFile file)
    {
        try
        {
            await using var stream = file.OpenReadStream();
            var html = await _docxProcessor.ExtractHtmlFromDocxAsync(stream, file.FileName);

            _logger.LogInformation("HTML extracted for article {ArticleId}: {Chars} characters", articleId, html.Length);
            return html;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process DOCX for article {ArticleId}", articleId);
            throw;
        }
    }

    private async Task<string> ComputeFileChecksumAsync(IFormFile file)
    {
        await using var stream = file.OpenReadStream();
        var memoryStream = new MemoryStream();
        await stream.CopyToAsync(memoryStream);
        memoryStream.Position = 0;

        return await _docxProcessor.ComputeChecksumAsync(memoryStream);
    }

    private static ArticleResponseDto ToDto(Article article) => new()
    {
        Id = article.Id,
        Title = article.Title,
        Slug = article.Slug,
        ContentType = article.ContentType,
        Summary = article.Summary,
        Category = article.Category ?? string.Empty,
        Status = article.Status,
        Version = article.Version,
        ViewCount = article.ViewCount,
        TenantId = article.TenantId,
        AuthorId = article.AuthorId,
        CreatedAt = article.CreatedAt,
        UpdatedAt = article.UpdatedAt,
        PublishedAt = article.PublishedAt,
        HtmlLastGeneratedAt = article.HtmlLastGeneratedAt,
        HtmlContentCache = article.HtmlContentCache,
        IsDeleted = article.IsDeleted
    };

    #endregion
}