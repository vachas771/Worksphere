using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Categories;

public class CreateCategoryDto
{
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    /// <summary>The support department responsible for tickets of this category.</summary>
    [Range(1, int.MaxValue, ErrorMessage = "DepartmentId is required.")]
    public int DepartmentId { get; set; }
}