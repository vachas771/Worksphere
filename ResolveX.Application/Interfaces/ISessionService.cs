using ResolveX.Application.DTOs.Auth;

namespace ResolveX.Application.Interfaces;

public interface ISessionService
{
    /// <summary>Signs the user in: issues an access token and a refresh token.</summary>
    Task<AuthResultDto> StartSessionAsync(UserInfoDto user);

    /// <summary>Trades a valid refresh token for a new access token and a new refresh token.</summary>
    Task<AuthResultDto> RefreshAsync(string refreshToken);

    /// <summary>Ends the session that belongs to this refresh token.</summary>
    Task LogoutAsync(string refreshToken);

    /// <summary>Ends all refresh-token sessions that belong to a user.</summary>
    Task LogoutAllAsync(string userId);
}