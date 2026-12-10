using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Users;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = Roles.SuperAdmin)]   // every action below is Super Admin only
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<UserDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] UserListQueryDto query)
    {
        return Ok(await _userService.GetUsersAsync(query));
    }

    [HttpGet("{id}")]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(string id)
    {
        return Ok(await _userService.GetByIdAsync(id));
    }

    /// <summary>Replaces the user's roles. Takes effect in the user's next login token.</summary>
    [HttpPut("{id}/roles")]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateRoles(string id, [FromBody] UpdateUserRolesDto request)
    {
        return Ok(await _userService.UpdateRolesAsync(id, request));
    }

    [HttpPut("{id}/department")]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateDepartment(string id, [FromBody] UpdateUserDepartmentDto request)
    {
        return Ok(await _userService.UpdateDepartmentAsync(id, request));
    }

    [HttpPut("{id}/status")]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateUserStatusDto request)
    {
        return Ok(await _userService.UpdateStatusAsync(id, request));
    }
}