using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Groups;
using KnowledgeBase.Api.Models;
using Microsoft.EntityFrameworkCore;
using KnowledgeBase.Api.Helpers;

namespace KnowledgeBase.Api.Services;

public class OrgStructureImporter : IOrgStructureImporter
{
    private readonly ApplicationDbContext _context;

    public OrgStructureImporter(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<ImportResult> ImportAsync(int tenantId, JsonOrgStructureDto request)
    {
        var result = new ImportResult();

        if (request.Mode == ImportMode.Override)
        {
            await HandleOverrideMode(tenantId, result);
        }

        foreach (var node in request.Groups)
        {
            await ProcessGroupNodeAsync(null, node, tenantId, result);
        }

        await _context.SaveChangesAsync();

        return result;
    }
    private async Task HandleOverrideMode(int tenantId, ImportResult result)
    {
        var existingGroups = await _context.OrganizationGroups
            .Where(g => g.TenantId == tenantId)
            .Include(g => g.UserGroups) 
            .Include(g => g.ParentGroup) 
            .ToListAsync();

        foreach (var group in existingGroups)
        {
            group.ParentGroupId = null;
        }

        foreach (var group in existingGroups)
        {
            if (group.UserGroups.Any())
            {
                _context.UserGroups.RemoveRange(group.UserGroups);
                result.GroupsDeleted += group.UserGroups.Count;
            }
        }

        await _context.SaveChangesAsync();

        foreach (var group in existingGroups)
        {
            _context.OrganizationGroups.Remove(group);
            result.GroupsDeleted++;
        }

        await _context.SaveChangesAsync();
    }

    private async Task<int> ProcessGroupNodeAsync(int? parentId, GroupImportNode node, int tenantId, ImportResult result)
    {
        // Try to find existing group by slug first
        var existingGroup = await _context.OrganizationGroups
            .FirstOrDefaultAsync(g => g.TenantId == tenantId && g.Slug == SlugHelper.Generate(node.Name));

        if (existingGroup != null && existingGroup.ParentGroupId == parentId)
        {
            // UPDATE existing group (match by slug + parent position)
            existingGroup.Name = node.Name.Trim();
            existingGroup.Metadata = node.MetadataJson ?? "{}";
            existingGroup.UpdatedAt = DateTime.UtcNow;
            result.GroupsUpdated++;
            
            return existingGroup.Id;
        }

        // CREATE new group
        var slug = await SlugHelper.GenerateUniqueAsync(_context, node.Name, tenantId);
        
        var group = new OrganizationGroup
        {
            TenantId = tenantId,
            Name = node.Name.Trim(),
            ParentGroupId = parentId,
            Metadata = node.MetadataJson ?? "{}",
            Slug = slug,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = null
        };

        _context.OrganizationGroups.Add(group);
        await _context.SaveChangesAsync(); // Get ID before processing children

        result.GroupsCreated++;
        result.CreatedGroupIds.Add(group.Id);

        if (node.Children != null)
        {
            foreach (var childNode in node.Children)
            {
                await ProcessGroupNodeAsync(group.Id, childNode, tenantId, result);
            }
        }

        return group.Id;
    }
}