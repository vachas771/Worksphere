namespace ResolveX.API.Middleware;

/// <summary>Adds protective HTTP headers to every response.</summary>
public class SecurityHeadersMiddleware
{
    private readonly RequestDelegate _next;

    public SecurityHeadersMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public Task InvokeAsync(HttpContext context)
    {
        // OnStarting runs just before the response headers are sent, so the headers are always added.
        context.Response.OnStarting(() =>
        {
            var headers = context.Response.Headers;

            headers["X-Content-Type-Options"] = "nosniff";     // browsers must not guess content types
            headers["X-Frame-Options"] = "DENY";               // cannot be shown inside someone else's frame
            headers["Referrer-Policy"] = "no-referrer";
            headers["Cache-Control"] = "no-store";             // API data is private: do not cache it

            return Task.CompletedTask;
        });

        return _next(context);
    }
}