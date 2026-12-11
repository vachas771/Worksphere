using ResolveX.Core.Models;

namespace ResolveX.Core.Interfaces;

public interface IUserRepository
{
    Task<int?> GetDepartmentIdAsync(string userId);
    Task<UserSummary?> GetSummaryAsync(string userId);

    /// <summary>Active ITSupport / HRAdmin users who belong to the given department.</summary>
    Task<List<UserSummary>> GetActiveStaffByDepartmentAsync(int departmentId);
    /// <summary>Ids of active users who have the given role.</summary>
    Task<List<string>> GetActiveUserIdsInRoleAsync(string roleName);
}