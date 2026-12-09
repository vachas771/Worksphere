using Microsoft.OpenApi.Models;
using ResolveX.Infrastructure;
using ResolveX.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

// ---------- 1. Register services (Dependency Injection container) ----------
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Connection string 'DefaultConnection' was not found. " +
        "Set it with: dotnet user-secrets set \"ConnectionStrings:DefaultConnection\" \"...\"");

builder.Services.AddInfrastructure(connectionString);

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
});

var app = builder.Build();

// ---------- 2. Seed the roles (runs on every startup, only creates missing ones) ----------
using (var scope = app.Services.CreateScope())
{
    await RoleSeeder.SeedRolesAsync(scope.ServiceProvider);
}

// ---------- 3. Configure the HTTP request pipeline (middleware) ----------
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();