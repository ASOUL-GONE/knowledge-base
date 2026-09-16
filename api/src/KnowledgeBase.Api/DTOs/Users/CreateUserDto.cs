using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Users;

public class CreateUserDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(2), MaxLength(255)]
    public string Name { get; set; } = string.Empty;

    [Required, MinLength(8)]
    public string Password { get; set; } = string.Empty;

    public string Role { get; set; } = "user"; // user | admin (global_admin blocked except by global_admin)
}