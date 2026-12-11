using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;

namespace ResolveX.Infrastructure.Data;

public static class SlaPolicySeeder
{
    /// <summary>Adds the default policy for any priority that has none. Never changes existing policies.</summary>
    public static async Task SeedAsync(IServiceProvider services)
    {
        var context = services.GetRequiredService<ApplicationDbContext>();

        var existing = await context.SlaPolicies.Select(p => p.Priority).ToListAsync();

        var defaults = new[]
        {
            (Priority: TicketPriority.Critical, Response: 15, Resolution: 240),
            (Priority: TicketPriority.High, Response: 60, Resolution: 480),
            (Priority: TicketPriority.Medium, Response: 240, Resolution: 1440),
            (Priority: TicketPriority.Low, Response: 480, Resolution: 4320)
        };

        foreach (var d in defaults.Where(d => !existing.Contains(d.Priority)))
        {
            context.SlaPolicies.Add(new SlaPolicy
            {
                Priority = d.Priority,
                ResponseMinutes = d.Response,
                ResolutionMinutes = d.Resolution
            });
        }

        await context.SaveChangesAsync();
    }
}