using ResolveX.Application.DTOs.Auth;

namespace ResolveX.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResultDto> RegisterAsync(RegisterRequestDto request);
    Task<AuthResultDto> LoginAsync(LoginRequestDto request);
    Task RequestPasswordResetAsync(string email, CancellationToken cancellationToken);
    Task<AuthResultDto> ResetPasswordAsync(string email, string token, string newPassword);
}