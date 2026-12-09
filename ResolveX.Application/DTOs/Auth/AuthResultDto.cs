namespace ResolveX.Application.DTOs.Auth;

public class AuthResultDto
{
    public bool Succeeded { get; set; }
    public IReadOnlyList<string> Errors { get; set; } = Array.Empty<string>();
    public UserInfoDto? User { get; set; }

    /// <summary>JWT access token. Only returned by login.</summary>
    public string? Token { get; set; }
    public DateTime? ExpiresAtUtc { get; set; }

    public static AuthResultDto Success(UserInfoDto user, string? token = null, DateTime? expiresAtUtc = null) =>
        new() { Succeeded = true, User = user, Token = token, ExpiresAtUtc = expiresAtUtc };

    public static AuthResultDto Failure(IEnumerable<string> errors) =>
        new() { Succeeded = false, Errors = errors.ToList() };

    public static AuthResultDto Failure(string error) =>
        Failure(new[] { error });
}