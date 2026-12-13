using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class RefreshTokenRepository : IRefreshTokenRepository
{
    private readonly ApplicationDbContext _context;

    public RefreshTokenRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(RefreshToken token)
    {
        _context.RefreshTokens.Add(token);
        await _context.SaveChangesAsync();
    }

    public async Task<RefreshToken?> GetByHashAsync(string tokenHash)
    {
        return await _context.RefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.TokenHash == tokenHash);
    }

    public async Task<bool> TryRevokeAsync(int tokenId, string? replacedByHash, DateTime nowUtc)
    {
        // One UPDATE that only succeeds if the token is still unused: if two requests arrive
        // at the same moment, exactly one of them gets "1 row changed".
        var rows = await _context.RefreshTokens
            .Where(t => t.Id == tokenId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.RevokedAt, (DateTime?)nowUtc)
                .SetProperty(t => t.ReplacedByTokenHash, replacedByHash));

        return rows == 1;
    }

    public async Task<int> RevokeAllForUserAsync(string userId)
    {
        var now = DateTime.UtcNow;

        return await _context.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, (DateTime?)now));
    }

    public async Task DeleteExpiredAsync(string userId, DateTime olderThanUtc)
    {
        await _context.RefreshTokens
            .Where(t => t.UserId == userId && t.ExpiresAt < olderThanUtc)
            .ExecuteDeleteAsync();
    }
}