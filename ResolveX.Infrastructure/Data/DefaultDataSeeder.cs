using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ResolveX.Core.Entities;

namespace ResolveX.Infrastructure.Data;

public static class DefaultDataSeeder
{
    /// <summary>Creates the starter support departments and categories on a brand-new database.</summary>
    public static async Task SeedAsync(IServiceProvider services)
    {
        var context = services.GetRequiredService<ApplicationDbContext>();

        if (await context.Departments.AnyAsync())
        {
            return;
        }

        var itSupport = new Department
        {
            Name = "IT Support",
            Description = "Hardware, software, email, network and access issues",
            IsSupportDepartment = true
        };
        var hr = new Department
        {
            Name = "Human Resources",
            Description = "Employee records, ID cards and HR requests",
            IsSupportDepartment = true
        };
        var administration = new Department
        {
            Name = "Administration",
            Description = "Office infrastructure, facilities and maintenance",
            IsSupportDepartment = true
        };

        context.Departments.AddRange(itSupport, hr, administration);

        context.Categories.AddRange(
            new Category { Name = "Laptop / Hardware Issue", Department = itSupport },
            new Category { Name = "Email / Outlook Issue", Department = itSupport },
            new Category { Name = "VPN / Network Connectivity", Department = itSupport },
            new Category { Name = "Software Installation Request", Department = itSupport },
            new Category { Name = "Printer Issue", Department = itSupport },
            new Category { Name = "Access Permission Request", Department = itSupport },
            new Category { Name = "Employee ID Card Issue", Department = hr },
            new Category { Name = "Office Infrastructure / Maintenance", Department = administration });

        await context.SaveChangesAsync();
    }
}