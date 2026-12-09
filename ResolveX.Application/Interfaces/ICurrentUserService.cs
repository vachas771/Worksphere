namespace ResolveX.Application.Interfaces;

/// <summary>Who is making the current request. Implemented in the API project.</summary>
public interface ICurrentUserService
{
    /// <summary>The logged-in user's id (the "sub" claim in the token).</summary>
    string UserId { get; }

    bool IsInRole(string role);
}