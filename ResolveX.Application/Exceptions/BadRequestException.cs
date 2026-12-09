namespace ResolveX.Application.Exceptions;

/// <summary>The request breaks a business rule. Becomes HTTP 400.</summary>
public class BadRequestException : Exception
{
    public BadRequestException(string message) : base(message) { }
}