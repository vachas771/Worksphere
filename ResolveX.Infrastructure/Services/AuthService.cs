using Microsoft.AspNetCore.Identity;
using ResolveX.Application.DTOs.Auth;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;

namespace ResolveX.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;

    // UserManager is injected by the DI container.
    public AuthService(UserManager<ApplicationUser> userManager)
    {
        _userManager = userManager;
    }

    public async Task<AuthResultDto> RegisterAsync(RegisterRequestDto request)
    {
        var email = request.Email.Trim();

        var user = new ApplicationUser
        {
            UserName = email,          // we log in with email, so it doubles as username
            Email = email,
            FullName = request.FullName.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        // Validates the password rules, hashes it and saves the user.
        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            return AuthResultDto.Failure(createResult.Errors.Select(e => e.Description));
        }

        // Everyone who self-registers is an Employee. Higher roles are given by a Super Admin.
        var roleResult = await _userManager.AddToRoleAsync(user, Roles.Employee);
        if (!roleResult.Succeeded)
        {
            // Don't leave a half-created account behind.
            await _userManager.DeleteAsync(user);
            return AuthResultDto.Failure("Registration failed while assigning the default role.");
        }

        return AuthResultDto.Success(await BuildUserInfoAsync(user));
    }

    public async Task<AuthResultDto> LoginAsync(LoginRequestDto request)
    {
        // The same message for "no such user" and "wrong password" stops attackers
        // from discovering which emails are registered.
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
            // Counts the failure; after the configured limit the account is locked.
            await _userManager.AccessFailedAsync(user);
            return AuthResultDto.Failure(invalidCredentials);
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        return AuthResultDto.Success(await BuildUserInfoAsync(user));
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