namespace ResolveX.Application.DTOs.Users;

public class UpdateUserDepartmentDto
{
    /// <summary>Set to null to remove the user from any department.</summary>
    public int? DepartmentId { get; set; }
}