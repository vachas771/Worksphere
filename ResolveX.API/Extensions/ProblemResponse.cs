using Microsoft.AspNetCore.Mvc;

namespace ResolveX.API.Extensions;

/// <summary>Writes the standard JSON error body used by every error the API returns.</summary>
public static class ProblemResponse
{
    public static Task WriteAsync(
        HttpContext context,
        int statusCode,
        string title,
        string detail,
        CancellationToken cancellationToken = default)
    {
        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = context.Request.Path
        };

        // Support staff can search the server log for this id when a user reports an error.
        problem.Extensions["traceId"] = context.TraceIdentifier;

        context.Response.StatusCode = statusCode;

        return context.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: "application/problem+json",
            cancellationToken: cancellationToken);
    }
}