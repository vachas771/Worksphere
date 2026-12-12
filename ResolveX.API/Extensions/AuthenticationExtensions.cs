using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Settings;

namespace ResolveX.API.Extensions;

public static class AuthenticationExtensions
{
    public static IServiceCollection AddJwtAuthentication(
        this IServiceCollection services,
        JwtSettings jwt)
    {
        services
            .AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                // Keep claim names exactly as written in the token ("sub", "role", ...).
                options.MapInboundClaims = false;

                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,

                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,

                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SecretKey)),

                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero,

                    NameClaimType = "name",
                    RoleClaimType = "role"
                };

                options.Events = new JwtBearerEvents
                {
                    // Runs after the signature and expiry checks passed.
                    OnTokenValidated = async context =>
                    {
                        var userId = context.Principal?.FindFirst("sub")?.Value;
                        var users = context.HttpContext.RequestServices.GetRequiredService<IUserRepository>();

                        var user = userId is null ? null : await users.GetSummaryAsync(userId);

                        if (user is null || !user.IsActive)
                        {
                            context.Fail("The account is inactive or no longer exists.");
                            return;
                        }

                        // Trust the database for roles, not the (possibly old) token.
                        if (context.Principal?.Identity is ClaimsIdentity identity)
                        {
                            foreach (var claim in identity.FindAll("role").ToList())
                            {
                                identity.RemoveClaim(claim);
                            }

                            foreach (var role in user.Roles)
                            {
                                identity.AddClaim(new Claim("role", role));
                            }
                        }
                    },

                    // 401: no token, an invalid or expired token, or a deactivated account.
                    OnChallenge = context =>
                    {
                        context.HandleResponse();
                        context.Response.Headers["WWW-Authenticate"] = "Bearer";

                        return ProblemResponse.WriteAsync(
                            context.HttpContext,
                            StatusCodes.Status401Unauthorized,
                            "Unauthorized",
                            "Authentication is required. Send a valid, unexpired Bearer token for an active account.");
                    },

                    // 403: logged in, but the role is not allowed.
                    OnForbidden = context => ProblemResponse.WriteAsync(
                        context.HttpContext,
                        StatusCodes.Status403Forbidden,
                        "Forbidden",
                        "You do not have permission to perform this action.")
                };
            });

        services.AddAuthorization();

        return services;
    }
}