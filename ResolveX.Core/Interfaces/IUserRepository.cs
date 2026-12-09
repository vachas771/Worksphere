namespace ResolveX.Core.Interfaces;

public interface IUserRepository
{
    /// <summary>The department a user belongs to, or null if none is assigned.</summary>
    Task<int?> GetDepartmentIdAsync(string userId);
}