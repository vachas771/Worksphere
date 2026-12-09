namespace ResolveX.Application.Exceptions;

/// <summary>The request conflicts with existing data (duplicate, record in use). Becomes HTTP 409.</summary>
public class ConflictException : Exception
{
    public ConflictException(string message) : base(message) { }
}