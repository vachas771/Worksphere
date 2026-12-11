using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ResolveX.Application.Interfaces;

namespace ResolveX.Infrastructure.Services;

public class SlaEscalationBackgroundService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(5);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<SlaEscalationBackgroundService> _logger;

    public SlaEscalationBackgroundService(IServiceScopeFactory scopeFactory, ILogger<SlaEscalationBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);

        do
        {
            try
            {
                // Hosted services are singletons, but DbContext is scoped,
                // so we create a fresh scope for every run.
                using var scope = _scopeFactory.CreateScope();
                var sla = scope.ServiceProvider.GetRequiredService<ISlaService>();
                await sla.CheckBreachesAsync(stoppingToken);
            }
            catch (OperationCanceledException) { /* app is shutting down */ }
            catch (Exception ex)
            {
                // Never let the job crash the app
                _logger.LogError(ex, "Error while checking SLA breaches.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}