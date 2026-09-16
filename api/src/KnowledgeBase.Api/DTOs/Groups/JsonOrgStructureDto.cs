using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Groups;

public class JsonOrgStructureDto
{
    [Required]
    public List<GroupImportNode> Groups { get; set; } = new();

    [Range(0, 1)] // Force valid enum values
    public ImportMode Mode { get; set; } = ImportMode.Merge;
}

public enum ImportMode
{
    Merge = 0,
    Override = 1
}

public class GroupImportNode
{
    [Required]
    public string Name { get; set; } = string.Empty;

    public string? MetadataJson { get; set; }

    public List<GroupImportNode>? Children { get; set; }
}