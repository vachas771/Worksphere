using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;

namespace ResolveX.API.Extensions;

public static class ApplicationServiceExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddScoped<IDepartmentService, DepartmentService>();
        services.AddScoped<ICategoryService, CategoryService>();

        return services;
    }
}