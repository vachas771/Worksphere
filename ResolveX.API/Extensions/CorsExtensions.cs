namespace ResolveX.API.Extensions;

public static class CorsExtensions
{
    public const string PolicyName = "FrontendPolicy";

    public static IServiceCollection AddFrontendCors(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        var origins = (configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
            .Select(o => o.Trim().TrimEnd('/'))
            .Where(o => o.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        foreach (var origin in origins)
        {
            var valid = Uri.TryCreate(origin, UriKind.Absolute, out var uri)
                && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
                && uri.PathAndQuery == "/";

            if (!valid)
            {
                throw new InvalidOperationException(
                    $"Invalid CORS origin '{origin}'. Use an exact origin such as https://helpdesk.company.com " +
                    "(no '*', no path).");
            }
        }

        if (origins.Length == 0)
        {
            if (!environment.IsDevelopment())
            {
                throw new InvalidOperationException(
                    "Cors:AllowedOrigins must list the frontend's origin(s) outside development.");
            }

            origins = new[] { "http://localhost:4200" };   // Angular's default dev address
        }

        services.AddCors(options =>
        {
            options.AddPolicy(PolicyName, policy => policy
                .WithOrigins(origins)
                .WithMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .WithHeaders("Authorization", "Content-Type", "Accept")
                // Headers Angular is allowed to read (browsers hide the others).
                .WithExposedHeaders("Content-Disposition", "Location", "Retry-After", "WWW-Authenticate")
                .SetPreflightMaxAge(TimeSpan.FromMinutes(10)));
        });

        return services;
    }
}