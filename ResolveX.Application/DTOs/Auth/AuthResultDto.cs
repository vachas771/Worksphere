namespace ResolveX.Application.DTOs.Auth;

public class AuthResultDto
{
    public bool Succeeded { get; set; }
    public IReadOnlyList<string> Errors { get; set; } = Array.Empty<string>();
    public UserInfoDto? User { get; set; }

    /// <summary>The JWT access token (send it as "Authorization: Bearer ...").</summary>
    public string? Token { get; set; }
    public DateTime? ExpiresAtUtc { get; set; }

    /// <summary>Used only to get a new access token from POST /api/auth/refresh.</summary>
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiresAtUtc { get; set; }

    public static AuthResultDto Success(
        UserInfoDto user,
        string? token = null,
        DateTime? expiresAtUtc = null,
        string? refreshToken = null,
        DateTime? refreshTokenExpiresAtUtc = null) =>
        new()
        {
            Succeeded = true,
            User = user,
            Token = token,
            ExpiresAtUtc = expiresAtUtc,
            RefreshToken = refreshToken,
            RefreshTokenExpiresAtUtc = refreshTokenExpiresAtUtc
        };

    public static AuthResultDto Failure(IEnumerable<string> errors) =>
        new() { Succeeded = false, Errors = errors.ToList() };

    public static AuthResultDto Failure(string error) =>
        Failure(new[] { error });
}