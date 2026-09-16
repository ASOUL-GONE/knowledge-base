using System.ComponentModel.DataAnnotations;

namespace KnowledgeBase.Api.DTOs.Users;

public class UpdateUserDto
{
    [Required, MinLength(2), MaxLength(255)]
    public string Name { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}