namespace ResolveX.Core.Models;

/// <summary>A small, read-only snapshot of a user used by business rules.</summary>
public class UserSummary
{
    public string Id { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int? DepartmentId { get; set; }
    public bool IsActive { get; set; }
    public List<string> Roles { get; set; } = new();
}