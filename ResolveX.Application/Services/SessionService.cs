using ResolveX.Application.DTOs.Auth;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class SessionService : ISessionService
{
    private const string InvalidRefreshToken = "The refresh token is invalid or has expired. Please sign in again.";

    // A token used twice within this time is most likely two browser tabs refreshing together, not theft.
    private static readonly TimeSpan ReuseGracePeriod = TimeSpan.FromSeconds(30);

    private readonly ITokenService _tokens;
    private readonly IRefreshTokenRepository _refreshTokens;
    private readonly IUserRepository _users;

    public SessionService(
        ITokenService tokens,
        IRefreshTokenRepository refreshTokens,
        IUserRepository users)
    {
        _tokens = tokens;
        _refreshTokens = refreshTokens;
        _users = users;
    }

    public async Task<AuthResultDto> StartSessionAsync(UserInfoDto user)
    {
        var now = DateTime.UtcNow;

        var (accessToken, accessExpiresAtUtc) = _tokens.GenerateToken(user);
        var refresh = _tokens.GenerateRefreshToken();

        // Only the hash is stored. The real token exists only in this response.
        await _refreshTokens.AddAsync(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = refresh.TokenHash,
            CreatedAt = now,
            ExpiresAt = refresh.ExpiresAtUtc
        });

        // Housekeeping: forget this user's tokens that expired more than 30 days ago.
        await _refreshTokens.DeleteExpiredAsync(user.Id, now.AddDays(-30));

        return AuthResultDto.Success(user, accessToken, accessExpiresAtUtc, refresh.Token, refresh.ExpiresAtUtc);
    }

    public async Task<AuthResultDto> RefreshAsync(string refreshToken)
    {
        var now = DateTime.UtcNow;

        var stored = await _refreshTokens.GetByHashAsync(_tokens.HashRefreshToken(refreshToken.Trim()));
        if (stored is null)
        {
            return AuthResultDto.Failure(InvalidRefreshToken);
        }

        if (stored.RevokedAt is { } revokedAt)
        {
            // This token was already used or revoked. Just now = probably two tabs.
            // Long ago = someone may have copied it, so end ALL of this user's sessions.
            var justRotated = stored.ReplacedByTokenHash is not null && now - revokedAt <= ReuseGracePeriod;

            if (!justRotated)
            {
                await _refreshTokens.RevokeAllForUserAsync(stored.UserId);
            }

            return AuthResultDto.Failure(InvalidRefreshToken);
        }

        if (stored.ExpiresAt <= now)
        {
            return AuthResultDto.Failure(InvalidRefreshToken);
        }

        // Roles and the active flag come from the database, not from the old token.
        var user = await _users.GetSummaryAsync(stored.UserId);
        if (user is null || !user.IsActive)
        {
            await _refreshTokens.RevokeAllForUserAsync(stored.UserId);
            return AuthResultDto.Failure(InvalidRefreshToken);
        }

        // Rotation: retire the old token (only one request can win this), then issue the new one.
        var replacement = _tokens.GenerateRefreshToken();

        if (!await _refreshTokens.TryRevokeAsync(stored.Id, replacement.TokenHash, now))
        {
            return AuthResultDto.Failure(InvalidRefreshToken);
        }

        await _refreshTokens.AddAsync(new RefreshToken
        {
            UserId = stored.UserId,
            TokenHash = replacement.TokenHash,
            CreatedAt = now,
            ExpiresAt = replacement.ExpiresAtUtc
        });

        var userInfo = new UserInfoDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Roles = user.Roles.OrderBy(r => r).ToList()
        };

        var (accessToken, accessExpiresAtUtc) = _tokens.GenerateToken(userInfo);

        return AuthResultDto.Success(userInfo, accessToken, accessExpiresAtUtc, replacement.Token, replacement.ExpiresAtUtc);
    }

    public async Task LogoutAsync(string refreshToken)
    {
        var stored = await _refreshTokens.GetByHashAsync(_tokens.HashRefreshToken(refreshToken.Trim()));

        // Unknown or already-ended tokens are ignored: logout always "works", and reveals nothing.
        if (stored is null || stored.RevokedAt is not null)
        {
            return;
        }

        await _refreshTokens.TryRevokeAsync(stored.Id, replacedByHash: null, DateTime.UtcNow);
    }

    public async Task LogoutAllAsync(string userId)
    {
        await _refreshTokens.RevokeAllForUserAsync(userId);
    }
}