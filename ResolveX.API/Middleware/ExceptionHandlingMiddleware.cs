using Microsoft.EntityFrameworkCore;
using ResolveX.API.Extensions;
using ResolveX.Application.Exceptions;

namespace ResolveX.API.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);   // run the rest of the pipeline
        }
        catch (Exception exception)
        {
            await HandleExceptionAsync(context, exception);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var (statusCode, title, detail) = exception switch
        {
            NotFoundException => (StatusCodes.Status404NotFound, "Resource not found", exception.Message),
            ConflictException => (StatusCodes.Status409Conflict, "Conflict", exception.Message),
            BadRequestException => (StatusCodes.Status400BadRequest, "Bad request", exception.Message),
            ForbiddenException => (StatusCodes.Status403Forbidden, "Forbidden", exception.Message),
            UnauthorizedAccessException => (StatusCodes.Status401Unauthorized, "Unauthorized", exception.Message),

            // Someone else saved the same record first.
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Conflict",
                "This record was changed by someone else while you were working on it. Please reload it and try again."),

            BadHttpRequestException badRequest => (badRequest.StatusCode, "Invalid request", badRequest.Message),

            // Anything else is a bug: log everything, tell the caller nothing about the internals.
            _ => (StatusCodes.Status500InternalServerError, "Server error",
                "An unexpected error occurred. Please try again later.")
        };

        if (statusCode == StatusCodes.Status500InternalServerError)
        {
            _logger.LogError(exception, "Unhandled exception on {Method} {Path} (trace {TraceId})",
                context.Request.Method, context.Request.Path, context.TraceIdentifier);
        }
        else
        {
            _logger.LogWarning("{Title} on {Method} {Path}: {Message}",
                title, context.Request.Method, context.Request.Path, exception.Message);
        }

        if (context.Response.HasStarted)
        {
            return;   // too late to change the response
        }

        await ProblemResponse.WriteAsync(context, statusCode, title, detail);
    }
}