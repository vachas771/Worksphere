using System.Net.Mail;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ResolveX.Application.DTOs.Auth;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Infrastructure.Settings;

namespace ResolveX.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ISessionService _sessions;
    private readonly IEmailSender _emailSender;
    private readonly PasswordResetSettings _passwordResetSettings;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        ISessionService sessions,
        IEmailSender emailSender,
        IOptions<PasswordResetSettings> passwordResetSettings,
        ILogger<AuthService> logger)
    {
        _userManager = userManager;
        _sessions = sessions;
        _emailSender = emailSender;
        _passwordResetSettings = passwordResetSettings.Value;
        _logger = logger;
    }

    public async Task<AuthResultDto> RegisterAsync(RegisterRequestDto request)
    {
        var email = request.Email.Trim();

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FullName = request.FullName.Trim(),
            DepartmentId = request.DepartmentId,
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

        // Issues the access token AND the refresh token.
        return await _sessions.StartSessionAsync(await BuildUserInfoAsync(user));
    }

    public async Task RequestPasswordResetAsync(string email, CancellationToken cancellationToken)
    {
        if (!_emailSender.IsConfigured)
        {
            throw new InvalidOperationException("SMTP email delivery is not configured.");
        }

        var user = await _userManager.FindByEmailAsync(email.Trim());
        if (user is null || !user.IsActive || string.IsNullOrWhiteSpace(user.Email))
        {
            return;
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var resetUrl = $"{_passwordResetSettings.FrontendUrl}?email={Uri.EscapeDataString(user.Email)}&token={Uri.EscapeDataString(token)}";
        var body =
            $"A password reset was requested for your WorkSphere account.{Environment.NewLine}{Environment.NewLine}" +
            $"Use this link within one hour to choose a new password:{Environment.NewLine}{resetUrl}{Environment.NewLine}{Environment.NewLine}" +
            "If you did not request this, you can ignore this email.";

        try
        {
            await _emailSender.SendAsync(user.Email, "Reset your WorkSphere password", body, cancellationToken);
        }
        catch (SmtpException exception)
        {
            _logger.LogError(exception, "Failed to send a password-reset email.");
        }
        catch (InvalidOperationException exception)
        {
            _logger.LogError(exception, "Failed to send a password-reset email.");
        }
        catch (FormatException exception)
        {
            _logger.LogError(exception, "Failed to send a password-reset email.");
        }
    }

    public async Task<AuthResultDto> ResetPasswordAsync(string email, string token, string newPassword)
    {
        var user = await _userManager.FindByEmailAsync(email.Trim());
        if (user is null || !user.IsActive)
        {
            return AuthResultDto.Failure("The reset link is invalid or has expired.");
        }

        var result = await _userManager.ResetPasswordAsync(user, token, newPassword);
        if (!result.Succeeded)
        {
            var errors = result.Errors.ToArray();
            if (errors.Length == 0 || errors.Any(error => error.Code == "InvalidToken"))
            {
                return AuthResultDto.Failure("The reset link is invalid or has expired.");
            }

            return AuthResultDto.Failure(errors.Select(error => error.Description));
        }

        await _userManager.ResetAccessFailedCountAsync(user);
        await _sessions.LogoutAllAsync(user.Id);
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
            DepartmentId = user.DepartmentId,
            DepartmentName = user.Department?.Name,
            Roles = roles.ToList()
        };
    }
}