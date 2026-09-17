using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Search;

public class SearchRequestDto
{
    [MaxLength(200)]
    public string? Query { get; set; }

    [MaxLength(50)]
    public string? Status { get; set; }

    [MaxLength(50)]
    public string? Category { get; set; }

    [MaxLength(100)]
    public List<string>? Tags { get; set; }

    public DateTime? FromDate { get; set; }

    public DateTime? ToDate { get; set; }

    [Range(1, 100)]
    public int Page { get; set; } = 1;

    [Range(1, 50)]
    public int PageSize { get; set; } = 10;

    [MaxLength(20)]
    public string SortBy { get; set; } = "relevance"; // relevance, date, views

    [MaxLength(4)]
    public string SortOrder { get; set; } = "desc"; // asc, desc
}