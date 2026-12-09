namespace ResolveX.Application.Exceptions;

/// <summary>The user is logged in but not allowed to do this. Becomes HTTP 403.</summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message) : base(message) { }
}