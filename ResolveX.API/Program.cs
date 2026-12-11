using System.Text.Json.Serialization;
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

// ---------- 2. Register services (Dependency Injection container) ----------
builder.Services.AddInfrastructure(connectionString, jwtSettings, storageSettings);
builder.Services.AddApplicationServices();
builder.Services.AddJwtAuthentication(jwtSettings);

builder.Services.AddSingleton(slaSettings);
builder.Services.AddHostedService<SlaEscalationWorker>();

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Send and accept enums as text ("InProgress") instead of numbers (4).
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "ResolveX API",
        Version = "v1",
        Description = "Employee IT Support and Workplace Issue Management System"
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
});

var app = builder.Build();

// ---------- 3. Seed roles, the first Super Admin and starter data ----------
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

// ---------- 4. Configure the HTTP request pipeline (middleware) ----------
app.UseMiddleware<ExceptionHandlingMiddleware>();   // first: catches errors from everything below

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();