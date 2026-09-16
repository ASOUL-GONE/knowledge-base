using KnowledgeBase.Api.DTOs.Groups;

namespace KnowledgeBase.Api.Services;

public interface IOrgStructureImporter
{
    Task<ImportResult> ImportAsync(int tenantId, JsonOrgStructureDto request);
}

public class ImportResult
{
    public int GroupsCreated { get; set; }
    public int GroupsUpdated { get; set; }
    public int GroupsDeleted { get; set; }
    public List<string> Errors { get; set; } = new();
    public List<int> CreatedGroupIds { get; set; } = new();
}