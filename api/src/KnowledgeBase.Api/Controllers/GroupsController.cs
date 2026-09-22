using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Groups;
using KnowledgeBase.Api.DTOs.Users;
using KnowledgeBase.Api.Services;
using KnowledgeBase.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using KnowledgeBase.Api.Helpers;

namespace KnowledgeBase.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin,global_admin")]
public class GroupsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IOrgStructureImporter _orgImporter;

    public GroupsController(ApplicationDbContext context, IOrgStructureImporter orgImporter)
    {
        _context = context;
        _orgImporter = orgImporter;
    }

    private int CurrentTenantId =>
        int.Parse(User.FindFirst("tenantId")!.Value);

    // GET: api/groups
    [HttpGet]
    public async Task<ActionResult<List<GroupResponseDto>>> GetGroups()
    {
        var groups = await _context.OrganizationGroups
            .Where(g => g.TenantId == CurrentTenantId)
            .OrderBy(g => g.ParentGroupId)
            .ThenBy(g => g.Id)
            .Select(g => new GroupResponseDto
            {
                Id = g.Id,
                Name = g.Name,
                TenantId = g.TenantId,
                ParentGroupId = g.ParentGroupId,
                MetadataJson = g.Metadata,
                CreatedAt = g.CreatedAt,
                UpdatedAt = g.UpdatedAt
            })
            .ToListAsync();

        return Ok(groups);
    }

    // GET: api/groups/tree
    [HttpGet("tree")]
    public async Task<ActionResult<List<GroupTreeNodeDto>>> GetTree()
    {
        var groups = await _context.OrganizationGroups
            .Where(g => g.TenantId == CurrentTenantId)
            .ToListAsync();

        return Ok(BuildTree(groups));
    }

    // GET: api/groups/5
    [HttpGet("{id}")]
    public async Task<ActionResult<GroupResponseDto>> GetGroup(int id)
    {
        var group = await _context.OrganizationGroups
            .FirstOrDefaultAsync(g => g.Id == id && g.TenantId == CurrentTenantId);

        if (group == null) return NotFound();

        return Ok(new GroupResponseDto
        {
            Id = group.Id,
            Name = group.Name,
            TenantId = group.TenantId,
            ParentGroupId = group.ParentGroupId,
            MetadataJson = group.Metadata,
            CreatedAt = group.CreatedAt,
            UpdatedAt = group.UpdatedAt
        });
    }

    // POST: api/groups
    [HttpPost]
    public async Task<ActionResult<GroupResponseDto>> CreateGroup(CreateGroupDto dto)
    {
        // Validate parent belongs to same tenant
        if (dto.ParentGroupId.HasValue)
        {
            var parentExists = await _context.OrganizationGroups
                .AnyAsync(g => g.Id == dto.ParentGroupId.Value && g.TenantId == CurrentTenantId);
            
            if (!parentExists) return BadRequest("Parent group not found in your tenant.");
        }

        // Auto-generate unique slug from name
        var slug = await SlugHelper.GenerateUniqueAsync(
            _context, 
            dto.Name, 
            CurrentTenantId);

        var group = new OrganizationGroup
        {
            TenantId = CurrentTenantId,
            Name = dto.Name.Trim(),
            ParentGroupId = dto.ParentGroupId,
            Metadata = dto.MetadataJson ?? "{}",
            Slug = slug  // Auto-generated
        };

        _context.OrganizationGroups.Add(group);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetGroup), new { id = group.Id }, 
            new GroupResponseDto
            {
                Id = group.Id,
                Name = group.Name,
                TenantId = group.TenantId,
                ParentGroupId = group.ParentGroupId,
                MetadataJson = group.Metadata,
                CreatedAt = group.CreatedAt,
                UpdatedAt = group.UpdatedAt
            });
    }

    // PUT: api/groups/5/groups (Bulk group assignment - replaces all existing groups for a user)
    [HttpPut("{id}/groups")]
    [Authorize(Roles = "admin,global_admin")]
    public async Task<IActionResult> UpdateUserGroups(int id, [FromBody] UpdateUserGroupsDto dto)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.TenantId == CurrentTenantId);

        if (user == null) return NotFound();

        // Remove ALL existing group assignments
        var existingAssignments = await _context.UserGroups
            .Where(ug => ug.UserId == id)
            .ToListAsync();
        _context.UserGroups.RemoveRange(existingAssignments);

        // Add new assignments
        foreach (var groupId in dto.GroupIds)
        {
            // Validate group exists
            var groupExists = await _context.OrganizationGroups
                .AnyAsync(g => g.Id == groupId && g.TenantId == CurrentTenantId);
            
            if (!groupExists) continue; // Skip invalid groups
            
            var assignment = new UserGroup
            {
                UserId = id,
                GroupId = groupId
            };
            _context.UserGroups.Add(assignment);
        }

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // PUT: api/groups/5
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateGroup(int id, UpdateGroupDto dto)
    {
        var group = await _context.OrganizationGroups
            .FirstOrDefaultAsync(g => g.Id == id && g.TenantId == CurrentTenantId);

        if (group == null) return NotFound();

        // Prevent setting self as parent (cycle)
        if (dto.ParentGroupId.HasValue && dto.ParentGroupId.Value == id)
            return BadRequest("Cannot set a group as its own parent.");

        // Validate new parent exists
        if (dto.ParentGroupId.HasValue)
        {
            var newParent = await _context.OrganizationGroups
                .FirstOrDefaultAsync(g => g.Id == dto.ParentGroupId.Value && g.TenantId == CurrentTenantId);
            
            if (newParent == null) return BadRequest("New parent group not found.");
        }

        // Regenerate slug if name changed
        if (dto.Name != null && dto.Name != group.Name)
        {
            group.Slug = await SlugHelper.GenerateUniqueAsync(
                _context,
                dto.Name,
                CurrentTenantId,
                excludeGroupId: id);
        }

        if (dto.Name != null) group.Name = dto.Name.Trim();
        if (dto.ParentGroupId != null) group.ParentGroupId = dto.ParentGroupId;
        if (dto.MetadataJson != null) group.Metadata = dto.MetadataJson;
        
        group.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/groups/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteGroup(int id)
    {
        var group = await _context.OrganizationGroups
            .Include(g => g.Children)
            .FirstOrDefaultAsync(g => g.Id == id && g.TenantId == CurrentTenantId);

        if (group == null) return NotFound();

        if (group.Children.Any())
            return BadRequest("Cannot delete a group that has children. Remove children first.");

        // Also delete user group assignments
        var assignments = await _context.UserGroups
            .Where(ug => ug.GroupId == id)
            .ToListAsync();
        _context.UserGroups.RemoveRange(assignments);

        _context.OrganizationGroups.Remove(group);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // GET: api/groups/5/members
    [HttpGet("{id}/members")]
    public async Task<ActionResult> GetGroupMembers(int id)
    {
        var groupExists = await _context.OrganizationGroups
            .AnyAsync(g => g.Id == id && g.TenantId == CurrentTenantId);
        
        if (!groupExists) return NotFound();

        var members = await _context.UserGroups
            .Include(ug => ug.User)
            .Where(ug => ug.GroupId == id)
            .Select(ug => new
            {
                ug.UserId,
                Email = ug.User.Email,
                Name = ug.User.Name,
                Role = ug.User.Role,
                MetadataJson = ug.Metadata
            })
            .ToListAsync();

        return Ok(members);
    }

    // POST: api/groups/5/assign
    [HttpPost("{id}/assign")]
    public async Task<IActionResult> AssignUser(int id, AssignUserToGroupDto dto)
    {
        var groupExists = await _context.OrganizationGroups
            .AnyAsync(g => g.Id == id && g.TenantId == CurrentTenantId);
        
        if (!groupExists) return NotFound();

        var userExists = await _context.Users
            .AnyAsync(u => u.Id == dto.UserId && u.TenantId == CurrentTenantId);
        
        if (!userExists) return BadRequest("User not found in your tenant.");

        var existing = await _context.UserGroups
            .AnyAsync(ug => ug.GroupId == id && ug.UserId == dto.UserId);
        
        if (existing) return Conflict("User already assigned to this group.");

        var assignment = new UserGroup
        {
            GroupId = id,
            UserId = dto.UserId,
            Metadata = dto.MetadataJson ?? "{}"
        };

        _context.UserGroups.Add(assignment);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/groups/5/users/{userId}
    [HttpDelete("{id}/users/{userId}")]
    public async Task<IActionResult> RemoveUserFromGroup(int id, int userId)
    {
        var assignment = await _context.UserGroups
            .FirstOrDefaultAsync(ug => ug.GroupId == id && ug.UserId == userId);

        if (assignment == null) return NotFound();

        _context.UserGroups.Remove(assignment);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // POST: api/groups/import-json
    [HttpPost("import-json")]
    public async Task<IActionResult> ImportOrgStructure([FromBody] JsonOrgStructureDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var result = await _orgImporter.ImportAsync(CurrentTenantId, dto);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    #region Helpers

    private static List<GroupTreeNodeDto> BuildTree(List<OrganizationGroup> allGroups)
    {
        var nodes = allGroups.Select(g => new GroupTreeNodeDto
        {
            Id = g.Id,
            Name = g.Name,
            ParentGroupId = g.ParentGroupId,
            MetadataJson = g.Metadata,
            Children = new List<GroupTreeNodeDto>()
        }).ToList();

        var roots = new List<GroupTreeNodeDto>();
        
        foreach (var node in nodes)
        {
            if (node.ParentGroupId.HasValue)
            {
                var parentNode = nodes.FirstOrDefault(p => p.Id == node.ParentGroupId.Value);
                parentNode?.Children.Add(node);
            }
            else
            {
                roots.Add(node);
            }
        }

        return roots.OrderBy(r => r.Name).ToList();
    }

    #endregion
}