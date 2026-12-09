namespace ResolveX.Application.Exceptions;

/// <summary>The requested record does not exist. Becomes HTTP 404.</summary>
public class NotFoundException : Exception
{
    public NotFoundException(string message) : base(message) { }
}