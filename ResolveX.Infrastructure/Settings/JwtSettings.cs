namespace ResolveX.Infrastructure.Settings;

public class JwtSettings
{
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;

    /// <summary>Signing key. Comes from User Secrets or an environment variable, never from source code.</summary>
    public string SecretKey { get; set; } = string.Empty;

    /// <summary>Lifetime of the access token. 60 for development, around 15 in production.</summary>
    public int ExpiryMinutes { get; set; } = 60;

    /// <summary>Lifetime of the refresh token in days.</summary>
    public int RefreshTokenDays { get; set; } = 7;
}