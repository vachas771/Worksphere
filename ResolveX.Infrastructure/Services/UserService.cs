using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Users;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Services;

public class UserService : IUserService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ApplicationDbContext _context;
    private readonly IDepartmentRepository _departments;
    private readonly ICurrentUserService _currentUser;

    public UserService(
        UserManager<ApplicationUser> userManager,
        ApplicationDbContext context,
        IDepartmentRepository departments,
        ICurrentUserService currentUser)
    {
        _userManager = userManager;
        _context = context;
        _departments = departments;
        _currentUser = currentUser;
    }

    public async Task<PagedResponse<UserDto>> GetUsersAsync(UserListQueryDto query)
    {
        var users = _context.Users.AsNoTracking().Include(u => u.Department).AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim();
            users = users.Where(u => u.FullName.Contains(search) || (u.Email != null && u.Email.Contains(search)));
        }

        if (query.DepartmentId.HasValue)
        {
            users = users.Where(u => u.DepartmentId == query.DepartmentId.Value);
        }

        if (query.IsActive.HasValue)
        {
            users = users.Where(u => u.IsActive == query.IsActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.Role))
        {
            var role = Roles.All.FirstOrDefault(r => string.Equals(r, query.Role.Trim(), StringComparison.OrdinalIgnoreCase))
                ?? throw new BadRequestException($"Unknown role '{query.Role}'.");

            users = users.Where(u =>
                _context.UserRoles.Any(ur => ur.UserId == u.Id &&
                    _context.Roles.Any(r => r.Id == ur.RoleId && r.Name == role)));
        }

        var totalCount = await users.CountAsync();

        var page = await users
            .OrderBy(u => u.FullName).ThenBy(u => u.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        // One extra query loads the roles of every user on this page.
        var ids = page.Select(u => u.Id).ToList();
        var rolePairs = await (
            from ur in _context.UserRoles
            join r in _context.Roles on ur.RoleId equals r.Id
            where ids.Contains(ur.UserId)
            select new { ur.UserId, RoleName = r.Name! }).ToListAsync();

        var rolesByUser = rolePairs
            .GroupBy(x => x.UserId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.RoleName).ToList());

        return new PagedResponse<UserDto>
        {
            Items = page.Select(u => ToDto(u, rolesByUser.GetValueOrDefault(u.Id) ?? new List<string>())).ToList(),
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<UserDto> GetByIdAsync(string id)
    {
        var user = await FindUserAsync(id);
        return ToDto(user, await _userManager.GetRolesAsync(user));
    }

    public async Task<UserDto> UpdateRolesAsync(string id, UpdateUserRolesDto request)
    {
        var user = await FindUserAsync(id);

        // Accept any capitalisation, but store the exact role names.
        var requested = new List<string>();
        foreach (var name in request.Roles)
        {
            var role = Roles.All.FirstOrDefault(r => string.Equals(r, name.Trim(), StringComparison.OrdinalIgnoreCase))
                ?? throw new BadRequestException($"Unknown role '{name}'. Valid roles: {string.Join(", ", Roles.All)}.");

            if (!requested.Contains(role))
            {
                requested.Add(role);
            }
        }

        var current = await _userManager.GetRolesAsync(user);
        var toAdd = requested.Except(current).ToList();
        var toRemove = current.Except(requested).ToList();

        if (toRemove.Contains(Roles.SuperAdmin))
        {
            var admins = await _userManager.GetUsersInRoleAsync(Roles.SuperAdmin);
            if (admins.Count <= 1)
            {
                throw new ConflictException("You cannot remove the Super Admin role from the last Super Admin.");
            }
        }

        if (toAdd.Count > 0)
        {
            EnsureSucceeded(await _userManager.AddToRolesAsync(user, toAdd));
        }

        if (toRemove.Count > 0)
        {
            EnsureSucceeded(await _userManager.RemoveFromRolesAsync(user, toRemove));
        }

        return ToDto(user, await _userManager.GetRolesAsync(user));
    }

    public async Task<UserDto> UpdateDepartmentAsync(string id, UpdateUserDepartmentDto request)
    {
        var user = await FindUserAsync(id);

        if (request.DepartmentId.HasValue)
        {
            var department = await _departments.GetByIdAsync(request.DepartmentId.Value)
                ?? throw new BadRequestException("The selected department does not exist.");

            if (!department.IsActive)
            {
                throw new BadRequestException("The selected department is not active.");
            }

            user.DepartmentId = department.Id;
            user.Department = department;
        }
        else
        {
            user.DepartmentId = null;
            user.Department = null;
        }

        EnsureSucceeded(await _userManager.UpdateAsync(user));

        return ToDto(user, await _userManager.GetRolesAsync(user));
    }

    public async Task<UserDto> UpdateStatusAsync(string id, UpdateUserStatusDto request)
    {
        var user = await FindUserAsync(id);

        if (!request.IsActive)
        {
            if (user.Id == _currentUser.UserId)
            {
                throw new BadRequestException("You cannot deactivate your own account.");
            }

            if (await _userManager.IsInRoleAsync(user, Roles.SuperAdmin))
            {
                var admins = await _userManager.GetUsersInRoleAsync(Roles.SuperAdmin);
                if (admins.Count(a => a.IsActive) <= 1)
                {
                    throw new ConflictException("You cannot deactivate the last active Super Admin.");
                }
            }
        }

        user.IsActive = request.IsActive;
        EnsureSucceeded(await _userManager.UpdateAsync(user));

        return ToDto(user, await _userManager.GetRolesAsync(user));
    }

    // ---------------------------------------------------------------- helpers

    private async Task<ApplicationUser> FindUserAsync(string id)
    {
        return await _context.Users
                   .Include(u => u.Department)
                   .FirstOrDefaultAsync(u => u.Id == id)
               ?? throw new NotFoundException($"User with id '{id}' was not found.");
    }

    private static void EnsureSucceeded(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new BadRequestException(string.Join(" ", result.Errors.Select(e => e.Description)));
        }
    }

    private static UserDto ToDto(ApplicationUser user, IEnumerable<string> roles) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email ?? string.Empty,
        DepartmentId = user.DepartmentId,
        DepartmentName = user.Department?.Name,
        IsActive = user.IsActive,
        Roles = roles.OrderBy(r => r).ToList(),
        CreatedAt = user.CreatedAt
    };
}