using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Constants;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class UserRepository : IUserRepository
{
    private readonly ApplicationDbContext _context;

    public UserRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int?> GetDepartmentIdAsync(string userId)
    {
        return await _context.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => u.DepartmentId)
            .FirstOrDefaultAsync();
    }

    public async Task<UserSummary?> GetSummaryAsync(string userId)
    {
        var user = await _context.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new UserSummary
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email ?? string.Empty,
                DepartmentId = u.DepartmentId,
                IsActive = u.IsActive
            })
            .FirstOrDefaultAsync();

        if (user is null)
        {
            return null;
        }

        // UserRoles links users to roles (Identity's join table).
        user.Roles = await (
            from ur in _context.UserRoles
            join r in _context.Roles on ur.RoleId equals r.Id
            where ur.UserId == userId
            select r.Name!).ToListAsync();

        return user;
    }

    public async Task<List<UserSummary>> GetActiveStaffByDepartmentAsync(int departmentId)
    {
        var rows = await (
            from u in _context.Users.AsNoTracking()
            where u.IsActive && u.DepartmentId == departmentId
            join ur in _context.UserRoles on u.Id equals ur.UserId
            join r in _context.Roles on ur.RoleId equals r.Id
            select new { u.Id, u.FullName, u.Email, u.DepartmentId, u.IsActive, RoleName = r.Name! })
            .ToListAsync();

        return rows
            .GroupBy(x => x.Id)
            .Select(g => new UserSummary
            {
                Id = g.Key,
                FullName = g.First().FullName,
                Email = g.First().Email ?? string.Empty,
                DepartmentId = g.First().DepartmentId,
                IsActive = g.First().IsActive,
                Roles = g.Select(x => x.RoleName).ToList()
            })
            .Where(u => u.Roles.Contains(Roles.ITSupport) || u.Roles.Contains(Roles.HRAdmin))
            .OrderBy(u => u.FullName)
            .ToList();
    }
    public async Task<List<string>> GetActiveUserIdsInRoleAsync(string roleName)
    {
        return await (
            from u in _context.Users.AsNoTracking()
            where u.IsActive
            join ur in _context.UserRoles on u.Id equals ur.UserId
            join r in _context.Roles on ur.RoleId equals r.Id
            where r.Name == roleName
            select u.Id).Distinct().ToListAsync();
    }
}