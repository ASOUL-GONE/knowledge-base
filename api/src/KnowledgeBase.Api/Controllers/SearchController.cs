using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Search;
using KnowledgeBase.Api.DTOs.Articles;
using KnowledgeBase.Api.Models;
using KnowledgeBase.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Controllers;

[ApiController]
[Route("api/search")]
[Authorize]
public class SearchController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ISearchService _searchService;
    private readonly IPermissionService _permissionService;
    private readonly ILogger<SearchController> _logger;

    public SearchController(
        ApplicationDbContext context,
        ISearchService searchService,
        IPermissionService permissionService,
        ILogger<SearchController> logger)
    {
        _context = context;
        _searchService = searchService;
        _permissionService = permissionService;
        _logger = logger;
    }

    private int CurrentTenantId =>
        int.Parse(User.FindFirst("tenantId")!.Value);

    private int CurrentUserId =>
        int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);

    // POST: api/search (Full search with filters)
    [HttpPost]
    public async Task<ActionResult<SearchResponseDto>> Search([FromBody] SearchRequestDto request)
    {
        var results = await _searchService.SearchAsync(CurrentTenantId.ToString(), request);

        var response = new SearchResponseDto
        {
            TotalCount = results.TotalCount,
            Page = results.Page,
            PageSize = results.PageSize,
            Articles = results.Articles,
            Query = request.Query,
            SearchDurationMs = results.SearchDurationMs
        };

        return Ok(response);
    }

    // GET: api/search/autocomplete (Suggestions)
    [HttpGet("autocomplete")]
    public async Task<ActionResult<List<ArticleResponseDto>>> Autocomplete(
        [FromQuery] string q,
        [FromQuery] int limit = 10)
    {
        if (string.IsNullOrWhiteSpace(q))
            return Ok(new List<ArticleResponseDto>());

        var suggestions = await _searchService.AutocompleteAsync(CurrentTenantId.ToString(), q, limit);

        var dtos = suggestions.Select(article => new ArticleResponseDto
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
            IsDeleted = article.IsDeleted,
            Tags = article.ArticleTags?.Select(at => at.Tag.Name).ToArray() ?? []
        }).ToList();

        return Ok(dtos);
    }

    // GET: api/search/popular (Popular articles by views)
    [HttpGet("popular")]
    public async Task<ActionResult<List<ArticleResponseDto>>> GetPopular([FromQuery] int limit = 10)
    {
        var articles = await _context.Articles
            .Include(a => a.ArticleTags)
                .ThenInclude(at => at.Tag)
            .Where(a => a.TenantId == CurrentTenantId && !a.IsDeleted && a.Status == "published")
            .OrderByDescending(a => a.ViewCount)
            .Take(limit)
            .ToListAsync();

        var dtos = articles.Select(article => new ArticleResponseDto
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
            IsDeleted = article.IsDeleted,
            Tags = article.ArticleTags?.Select(at => at.Tag.Name).ToArray() ?? []
        }).ToList();

        return Ok(dtos);
    }

    // POST: api/search/highlight (Get search snippet with highlighted terms)
    [HttpPost("highlight")]
    public async Task<ActionResult<string>> GetHighlightedSnippet(
        [FromBody] HighlightRequestDto request)
    {
        var article = await _context.Articles
            .Include(a => a.ArticleTags)
            .FirstOrDefaultAsync(a => 
                a.Id == request.ArticleId && 
                a.TenantId == CurrentTenantId && 
                !a.IsDeleted);

        if (article == null) return NotFound();

        var content = article.HtmlContentCache ?? article.Summary ?? "";
        var snippet = GenerateHighlightedSnippet(content, request.Query);

        return Ok(snippet);
    }

    private static string GenerateHighlightedSnippet(string content, string query)
    {
        if (string.IsNullOrWhiteSpace(query) || string.IsNullOrEmpty(content))
            return content;

        var searchTerm = query.Trim().ToLower();
        var safeSearch = searchTerm.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;");
        
        return content.Replace($"<{safeSearch}>", $"<mark>{safeSearch}</mark>", StringComparison.OrdinalIgnoreCase);
    }
}

public class HighlightRequestDto
{
    public int ArticleId { get; set; }
    public string Query { get; set; } = string.Empty;
}