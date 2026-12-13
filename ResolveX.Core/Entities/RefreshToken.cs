namespace ResolveX.Core.Entities;

/// <summary>One refresh token. Only its hash is stored, never the token itself.</summary>
public class RefreshToken
{
    public int Id { get; set; }

    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;

    /// <summary>SHA-256 of the token, in lower-case hex (64 characters).</summary>
    public string TokenHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }

    /// <summary>Set when the token was used, logged out, or revoked.</summary>
    public DateTime? RevokedAt { get; set; }

    /// <summary>Hash of the token that replaced this one when it was used.</summary>
    public string? ReplacedByTokenHash { get; set; }
}