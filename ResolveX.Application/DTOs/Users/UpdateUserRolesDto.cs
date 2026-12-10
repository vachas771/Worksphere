using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Users;

public class UpdateUserRolesDto
{
    /// <summary>The complete new set of roles (it replaces the old set).</summary>
    [Required]
    [MinLength(1, ErrorMessage = "At least one role is required.")]
    public List<string> Roles { get; set; } = new();
}