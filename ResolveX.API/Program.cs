using Microsoft.OpenApi.Models;
using ResolveX.API.Extensions;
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

// ---------- 2. Register services (Dependency Injection container) ----------
builder.Services.AddInfrastructure(connectionString, jwtSettings);
builder.Services.AddJwtAuthentication(jwtSettings);

builder.Services.AddControllers();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "ResolveX API",
        Version = "v1",
        Description = "Employee IT Support and Workplace Issue Management System"
    });

    // Adds the "Authorize" button to Swagger so tokens can be tested there too.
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

// ---------- 3. Seed roles and the first Super Admin ----------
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
}

// ---------- 4. Configure the HTTP request pipeline (middleware) ----------
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthentication();   // 1st: who is calling? (reads the token)
app.UseAuthorization();    // 2nd: are they allowed? (checks roles)

app.MapControllers();

app.Run();