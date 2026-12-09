using Microsoft.AspNetCore.Identity;
using ResolveX.Application.DTOs.Auth;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;

namespace ResolveX.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ITokenService _tokenService;

    public AuthService(UserManager<ApplicationUser> userManager, ITokenService tokenService)
    {
        _userManager = userManager;
        _tokenService = tokenService;
    }

    public async Task<AuthResultDto> RegisterAsync(RegisterRequestDto request)
    {
        var email = request.Email.Trim();

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FullName = request.FullName.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            return AuthResultDto.Failure(createResult.Errors.Select(e => e.Description));
        }

        var roleResult = await _userManager.AddToRoleAsync(user, Roles.Employee);
        if (!roleResult.Succeeded)
        {
            await _userManager.DeleteAsync(user);
            return AuthResultDto.Failure("Registration failed while assigning the default role.");
        }

        return AuthResultDto.Success(await BuildUserInfoAsync(user));
    }

    public async Task<AuthResultDto> LoginAsync(LoginRequestDto request)
    {
        const string invalidCredentials = "Invalid email or password.";

        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || !user.IsActive)
        {
            return AuthResultDto.Failure(invalidCredentials);
        }

        if (await _userManager.IsLockedOutAsync(user))
        {
            return AuthResultDto.Failure("Too many failed attempts. Please try again later.");
        }

        var passwordValid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!passwordValid)
        {
            await _userManager.AccessFailedAsync(user);
            return AuthResultDto.Failure(invalidCredentials);
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        var userInfo = await BuildUserInfoAsync(user);
        var (token, expiresAtUtc) = _tokenService.GenerateToken(userInfo);

        return AuthResultDto.Success(userInfo, token, expiresAtUtc);
    }

    private async Task<UserInfoDto> BuildUserInfoAsync(ApplicationUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);

        return new UserInfoDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email ?? string.Empty,
            Roles = roles.ToList()
        };
    }
}