using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Departments;

public class CreateDepartmentDto
{
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    /// <summary>True for departments that resolve tickets (IT Support, HR, Administration).</summary>
    public bool IsSupportDepartment { get; set; }
}