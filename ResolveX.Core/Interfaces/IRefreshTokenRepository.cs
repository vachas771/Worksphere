using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface IRefreshTokenRepository
{
    Task AddAsync(RefreshToken token);
    Task<RefreshToken?> GetByHashAsync(string tokenHash);

    /// <summary>
    /// Marks the token as used, but only if nobody did so before.
    /// Returns false if it was already revoked (another request won the race).
    /// </summary>
    Task<bool> TryRevokeAsync(int tokenId, string? replacedByHash, DateTime nowUtc);

    /// <summary>Ends every active session of the user. Returns how many tokens were revoked.</summary>
    Task<int> RevokeAllForUserAsync(string userId);

    /// <summary>Housekeeping: deletes the user's tokens that expired before the given moment.</summary>
    Task DeleteExpiredAsync(string userId, DateTime olderThanUtc);
}