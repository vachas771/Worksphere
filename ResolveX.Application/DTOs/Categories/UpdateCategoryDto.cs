using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Categories;

public class UpdateCategoryDto
{
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "DepartmentId is required.")]
    public int DepartmentId { get; set; }

    public bool IsActive { get; set; } = true;
}