using KnowledgeBase.Api.Data;
using KnowledgeBase.Api.DTOs.Users;
using KnowledgeBase.Api.DTOs.Groups;
using KnowledgeBase.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin,global_admin")] // Layer 1: only admins reach ANY endpoint here
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public UsersController(ApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>Current user's tenantId, extracted from the JWT.
    /// This is how we scope ALL queries to one tenant — never trust a tenantId from the request body.</summary>
    private int CurrentTenantId =>
        int.Parse(User.FindFirst("tenantId")!.Value);

    private int CurrentUserId =>
        int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);

    private bool IsGlobalAdmin =>
        User.IsInRole("global_admin");

    // GET: api/users
    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserResponseDto>>> GetUsers()
    {
        var users = await _context.Users
            .Where(u => u.TenantId == CurrentTenantId && u.IsActive)
            .Include(u => u.UserGroups)          // ← Load UserGroup assignments
            .ThenInclude(ug => ug.Group)     // ← Then load the actual Group
            .Select(u => new UserResponseDto
            {
                Id = u.Id,
                Email = u.Email,
                Name = u.Name,
                Role = u.Role,
                IsActive = u.IsActive,
                TenantId = u.TenantId,
                CreatedAt = u.CreatedAt,
                LastLogin = u.LastLogin,
                Groups = u.UserGroups.Select(ug => new KnowledgeBase.Api.DTOs.Groups.GroupResponseDto
                {
                    Id = ug.Group.Id,
                    Name = ug.Group.Name,
                    ParentGroupId = ug.Group.ParentGroupId,
                    TenantId = ug.Group.TenantId,
                    MetadataJson = ug.Group.Metadata,
                    CreatedAt = ug.Group.CreatedAt,
                    UpdatedAt = ug.Group.UpdatedAt
                }).ToList()
            })
            .ToListAsync();

        return Ok(users);
    }

    // GET: api/users/5
    [HttpGet("{id}")]
    public async Task<ActionResult<UserResponseDto>> GetUser(int id)
    {
        var user = await _context.Users
            .Include(u => u.UserGroups)
            .ThenInclude(ug => ug.Group)
            .FirstOrDefaultAsync(u => u.Id == id && u.TenantId == CurrentTenantId);

        if (user == null) return NotFound();

        var dto = new UserResponseDto
        {
            Id = user.Id,
            Email = user.Email,
            Name = user.Name,
            Role = user.Role,
            IsActive = user.IsActive,
            TenantId = user.TenantId,
            CreatedAt = user.CreatedAt,
            LastLogin = user.LastLogin,
            Groups = user.UserGroups.Select(ug => new KnowledgeBase.Api.DTOs.Groups.GroupResponseDto
            {
                Id = ug.Group.Id,
                Name = ug.Group.Name,
                ParentGroupId = ug.Group.ParentGroupId,
                TenantId = ug.Group.TenantId,
                MetadataJson = ug.Group.Metadata,
                CreatedAt = ug.Group.CreatedAt,
                UpdatedAt = ug.Group.UpdatedAt
            }).ToList()
        };

        return dto;
    }

    // POST: api/users
    [HttpPost]
    public async Task<ActionResult<UserResponseDto>> CreateUser(CreateUserDto dto)
    {
        // Only global admin can create admins (global admin "controls who is an admin")
        if (dto.Role == "admin" && !IsGlobalAdmin)
        {
            return Forbid();
        }

        var emailTaken = await _context.Users
            .AnyAsync(u => u.TenantId == CurrentTenantId
                        && u.Email.ToLower() == dto.Email.ToLower());
        if (emailTaken)
        {
            return Conflict(new { message = "A user with this email already exists." });
        }

        var user = new User
        {
            TenantId = CurrentTenantId,
            Email = dto.Email.Trim().ToLower(),
            Name = dto.Name.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = dto.Role,
            AuthProvider = "local"
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetUser), new { id = user.Id }, ToDto(user));
    }

    // PUT: api/users/5
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateUser(int id, UpdateUserDto dto)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.TenantId == CurrentTenantId);

        if (user == null) return NotFound();

        user.Name = dto.Name.Trim();
        user.IsActive = dto.IsActive;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(new { name = user.Name });
    }

    [HttpPut("profile")]
    [Authorize] // Update User name only
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);
        
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return NotFound();
        
        // Validate name
        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Name.Length > 100)
        {
            return BadRequest(new { message = "Name must be between 1-100 characters" });
        }
        
        user.Name = dto.Name.Trim();
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        
        return NoContent();
    }

    // PATCH: api/users/5/role  (global admin only)
    [HttpPatch("{id}/role")]
    [Authorize(Roles = "global_admin")]
    public async Task<IActionResult> UpdateRole(int id, [FromBody] string role)
    {
        if (role is not ("user" or "admin" or "global_admin"))
            return BadRequest(new { message = "Role must be 'user', 'admin', or 'global_admin'." });

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.TenantId == CurrentTenantId);

        if (user == null) return NotFound();

        if (user.Id == CurrentUserId && role != "global_admin")
            return BadRequest(new { message = "You cannot demote yourself." });

        user.Role = role;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/users/5  (soft delete — we keep the audit trail)
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.TenantId == CurrentTenantId);

        if (user == null) return NotFound();

        if (user.Id == CurrentUserId)
            return BadRequest(new { message = "You cannot deactivate yourself." });

        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private static UserResponseDto ToDto(User u) => new()
    {
        Id = u.Id,
        Email = u.Email,
        Name = u.Name,
        Role = u.Role,
        IsActive = u.IsActive,
        TenantId = u.TenantId,
        CreatedAt = u.CreatedAt,
        LastLogin = u.LastLogin
    };
    public class UpdateProfileDto
    {
        public string Name { get; set; }
    }
}