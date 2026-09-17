using KnowledgeBase.Api.DTOs.Search;
using KnowledgeBase.Api.Models;

namespace KnowledgeBase.Api.Services;

public interface ISearchService
{
    Task<SearchResults> SearchAsync(
        string tenantId,
        SearchRequestDto request,
        CancellationToken cancellationToken = default);

    Task<List<Article>> AutocompleteAsync(
        string tenantId,
        string query,
        int limit = 10,
        CancellationToken cancellationToken = default);
}