using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Users;

public class UserListQueryDto
{
    [StringLength(100)]
    public string? Search { get; set; }

    public string? Role { get; set; }
    public int? DepartmentId { get; set; }
    public bool? IsActive { get; set; }

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
}