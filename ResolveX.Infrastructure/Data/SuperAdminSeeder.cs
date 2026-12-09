using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;

namespace ResolveX.Infrastructure.Data;

public static class SuperAdminSeeder
{
    /// <summary>
    /// Creates the first Super Admin if the account does not exist yet. Safe to run on every startup.
    /// </summary>
    public static async Task SeedAsync(IServiceProvider services, string email, string password, string fullName)
    {
        var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();

        var existing = await userManager.FindByEmailAsync(email);
        if (existing is not null)
        {
            if (!await userManager.IsInRoleAsync(existing, Roles.SuperAdmin))
            {
                await userManager.AddToRoleAsync(existing, Roles.SuperAdmin);
            }
            return;
        }

        var admin = new ApplicationUser
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            FullName = fullName,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        var result = await userManager.CreateAsync(admin, password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Could not create the Super Admin account: {errors}");
        }

        await userManager.AddToRoleAsync(admin, Roles.SuperAdmin);
    }
}