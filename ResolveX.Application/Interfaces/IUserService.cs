using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Users;

namespace ResolveX.Application.Interfaces;

public interface IUserService
{
    Task<PagedResponse<UserDto>> GetUsersAsync(UserListQueryDto query);
    Task<UserDto> GetByIdAsync(string id);
    Task<UserDto> UpdateRolesAsync(string id, UpdateUserRolesDto request);
    Task<UserDto> UpdateDepartmentAsync(string id, UpdateUserDepartmentDto request);
    Task<UserDto> UpdateStatusAsync(string id, UpdateUserStatusDto request);
}