using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi.Models;
using ResolveX.API.BackgroundServices;
using ResolveX.API.Extensions;
using ResolveX.API.Middleware;
using ResolveX.Infrastructure;
using ResolveX.Infrastructure.Data;
using ResolveX.Infrastructure.Settings;

var builder = WebApplication.CreateBuilder(args);

// ---------- 1. Read configuration ----------
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Connection string 'DefaultConnection' was not found. " +
        "Set it with: dotnet user-secrets set \"ConnectionStrings:DefaultConnection\" \"...\"");

var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>()
    ?? throw new InvalidOperationException("The 'JwtSettings' section is missing from configuration.");

if (string.IsNullOrWhiteSpace(jwtSettings.SecretKey) || jwtSettings.SecretKey.Length < 32)
{
    throw new InvalidOperationException(
        "JwtSettings:SecretKey is missing or shorter than 32 characters. " +
        "Set it with: dotnet user-secrets set \"JwtSettings:SecretKey\" \"...\"");
}

var storageSettings = builder.Configuration.GetSection("FileStorage").Get<FileStorageSettings>()
    ?? new FileStorageSettings();

// A relative folder name is placed inside the API project folder.
if (!Path.IsPathRooted(storageSettings.RootPath))
{
    storageSettings.RootPath = Path.Combine(builder.Environment.ContentRootPath, storageSettings.RootPath);
}

var slaSettings = builder.Configuration.GetSection("Sla").Get<SlaSettings>() ?? new SlaSettings();

// ---------- 2. Server limits ----------
// Normal JSON requests are tiny: refuse anything over 1 MB. (The upload endpoint raises
// its own limit with [RequestSizeLimit].)
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 1 * 1024 * 1024;
});

// ---------- 3. Register services (Dependency Injection container) ----------
builder.Services.AddInfrastructure(connectionString, jwtSettings, storageSettings, builder.Configuration);
builder.Services.AddApplicationServices();
builder.Services.AddJwtAuthentication(jwtSettings);
builder.Services.AddApiRateLimiting(builder.Configuration);
builder.Services.AddFrontendCors(builder.Configuration, builder.Environment);

builder.Services.AddSingleton(slaSettings);
builder.Services.AddHostedService<SlaEscalationWorker>();

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Send and accept enums as text ("InProgress") instead of numbers (4).
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        // One consistent shape for "your input is invalid" errors.
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState
                .Where(entry => entry.Value?.Errors.Count > 0)
                .ToDictionary(
                    entry => ToCamelCase(entry.Key),
                    entry => entry.Value!.Errors
                        .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "The value is invalid." : e.ErrorMessage)
                        .ToArray());

            var problem = new ValidationProblemDetails(errors)
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Validation failed",
                Detail = "One or more fields are invalid. See 'errors' for details.",
                Instance = context.HttpContext.Request.Path
            };
            problem.Extensions["traceId"] = context.HttpContext.TraceIdentifier;

            return new BadRequestObjectResult(problem)
            {
                ContentTypes = { "application/problem+json" }
            };
        };
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "WorkSphere API",
        Version = "v1",
        Description =
            "An Intelligent Employee Service Management Platform.\n\n" +
            "**Authentication:** call `POST /api/auth/login`, copy the `token` from the response, click " +
            "**Authorize** and paste it. Tokens last 60 minutes.\n\n" +
            "**Roles:** Employee, ITSupport, HRAdmin, SuperAdmin. Each endpoint lists who may call it.\n\n" +
            "**Errors** use a standard JSON shape with `title`, `status`, `detail` and `traceId`. " +
            "Dates are UTC. Enums are sent as text."
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Paste the JWT token only (without the word 'Bearer')."
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });

    // Show the /// <summary> comments of the controllers in Swagger.
    var xmlFile = $"{typeof(Program).Assembly.GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
    {
        options.IncludeXmlComments(xmlPath);
    }
});

var app = builder.Build();

// ---------- 4. Seed roles, the first Super Admin and starter data ----------
using (var scope = app.Services.CreateScope())
{
    await RoleSeeder.SeedRolesAsync(scope.ServiceProvider);

    var adminEmail = builder.Configuration["SeedAdmin:Email"];
    var adminPassword = builder.Configuration["SeedAdmin:Password"];

    if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
    {
        await SuperAdminSeeder.SeedAsync(
            scope.ServiceProvider,
            adminEmail,
            adminPassword,
            builder.Configuration["SeedAdmin:FullName"] ?? "System Administrator");
    }

    await DefaultDataSeeder.SeedAsync(scope.ServiceProvider);
    await SlaPolicySeeder.SeedAsync(scope.ServiceProvider);
}

// ---------- 5. Configure the HTTP request pipeline (middleware) ----------
// The order matters: each piece wraps everything below it.
app.UseMiddleware<ExceptionHandlingMiddleware>();   // catches errors from everything below
app.UseMiddleware<SecurityHeadersMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts();   // tell browsers to use HTTPS only
}

app.UseHttpsRedirection();
app.UseCors(CorsExtensions.PolicyName); 

app.UseAuthentication();    // who is calling? (reads and checks the token)
app.UseRateLimiter();       // after authentication, so limits can be per user
app.UseAuthorization();     // are they allowed? (checks roles)

app.MapControllers();

app.Run();

// "Title" -> "title", "Rating" -> "rating" (JSON field names are camelCase)
static string ToCamelCase(string key) =>
    string.IsNullOrEmpty(key) || char.IsLower(key[0]) || key[0] == '$'
        ? key
        : char.ToLowerInvariant(key[0]) + key[1..];