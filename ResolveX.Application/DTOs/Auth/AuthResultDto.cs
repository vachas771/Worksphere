namespace ResolveX.Application.DTOs.Auth;

public class AuthResultDto
{
    public bool Succeeded { get; set; }
    public IReadOnlyList<string> Errors { get; set; } = Array.Empty<string>();
    public UserInfoDto? User { get; set; }

    public static AuthResultDto Success(UserInfoDto user) =>
        new() { Succeeded = true, User = user };

    public static AuthResultDto Failure(IEnumerable<string> errors) =>
        new() { Succeeded = false, Errors = errors.ToList() };

    public static AuthResultDto Failure(string error) =>
        Failure(new[] { error });
}