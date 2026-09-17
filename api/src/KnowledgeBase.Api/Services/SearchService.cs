using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Search;
using KnowledgeBase.Api.DTOs.Articles;
using KnowledgeBase.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Services;

public class SearchService : ISearchService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<SearchService> _logger;

    public SearchService(ApplicationDbContext context, ILogger<SearchService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<SearchResults> SearchAsync(
        string tenantId,
        SearchRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var stopwatch = System.Diagnostics.Stopwatch.StartNew();
        var tenantIdInt = int.Parse(tenantId);

        IQueryable<Article> query = _context.Articles
            .Where(a => a.TenantId == tenantIdInt && !a.IsDeleted);

        // Text search (CASE-INSENSITIVE)
        if (!string.IsNullOrWhiteSpace(request.Query))
        {
            var searchTerm = request.Query!.Trim().ToLower();
            
            query = query.Where(a =>
                a.Title.ToLower().Contains(searchTerm) ||
                (a.Summary != null && a.Summary.ToLower().Contains(searchTerm)) ||
                (a.HtmlContentCache != null && a.HtmlContentCache.ToLower().Contains(searchTerm)) ||
                (a.ArticleTags != null && a.ArticleTags.Any(at => at.Tag.Name.ToLower().Contains(searchTerm)))
            );
        }

        // Status filter
        if (!string.IsNullOrEmpty(request.Status))
        {
            query = query.Where(a => a.Status == request.Status!.ToLower());
        }

        // Category filter
        if (!string.IsNullOrEmpty(request.Category))
        {
            query = query.Where(a => a.Category == request.Category);
        }

        // Tag filter (case-insensitive)
        if (request.Tags != null && request.Tags.Count > 0)
        {
            query = query.Where(a => 
                a.ArticleTags != null && 
                a.ArticleTags.Any(at => request.Tags.Contains(at.Tag.Name)));
        }

        // Date range filters
        if (request.FromDate.HasValue)
        {
            query = query.Where(a => a.CreatedAt >= request.FromDate.Value);
        }

        if (request.ToDate.HasValue)
        {
            query = query.Where(a => a.CreatedAt <= request.ToDate.Value);
        }

        // Count total before pagination
        var totalCount = await query.CountAsync(cancellationToken);

        // Sorting
        query = request.SortBy.ToLower() switch
        {
            "date" or "createdat" or "updatedat" => 
                request.SortOrder.ToLower() == "asc"
                    ? query.OrderBy(a => a.UpdatedAt)
                    : query.OrderByDescending(a => a.UpdatedAt),
            "views" or "viewcount" => 
                request.SortOrder.ToLower() == "asc"
                    ? query.OrderBy(a => a.ViewCount)
                    : query.OrderByDescending(a => a.ViewCount),
            _ => // "relevance" - use updatedAt as proxy
                request.SortOrder.ToLower() == "asc"
                    ? query.OrderBy(a => a.UpdatedAt)
                    : query.OrderByDescending(a => a.UpdatedAt)
        };

        // Pagination
        var skip = (request.Page - 1) * request.PageSize;
        var articles = await query
            .Skip(skip)
            .Take(request.PageSize)
            .Include(a => a.ArticleTags)
                .ThenInclude(at => at.Tag)
            .ToListAsync(cancellationToken);

        stopwatch.Stop();

        return new SearchResults
        {
            Articles = articles.Select(MapToResponse).ToList(),
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize,
            SearchDurationMs = stopwatch.ElapsedMilliseconds
        };
    }

    public async Task<List<Article>> AutocompleteAsync(
        string tenantId,
        string query,
        int limit = 10,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(query))
            return new List<Article>();

        var searchTerm = query!.Trim().ToLower();
        var tenantIdInt = int.Parse(tenantId);

        return await _context.Articles
            .Where(a => 
                a.TenantId == tenantIdInt &&
                !a.IsDeleted &&
                (EF.Functions.Like(a.Title.ToLower(), $"%{searchTerm}%") ||
                 EF.Functions.Like((a.Summary ?? "").ToLower(), $"%{searchTerm}%")))
            .OrderBy(a => a.Title)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }

    private static ArticleResponseDto MapToResponse(Article article) => new()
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
    };
}

public class SearchResults
{
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public List<ArticleResponseDto> Articles { get; set; } = new();
    public decimal SearchDurationMs { get; set; }
}