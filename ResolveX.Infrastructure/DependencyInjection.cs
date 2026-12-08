using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registers everything the Infrastructure layer provides.
    /// Called once from Program.cs.
    /// </summary>
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        string connectionString)
    {
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseMySql(
                connectionString,
                new MySqlServerVersion(new Version(8, 0, 36))));

        return services;
    }
}