using ResolveX.Application.Interfaces;
using ResolveX.Infrastructure.Settings;

namespace ResolveX.API.BackgroundServices;

public class SlaEscalationWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly SlaSettings _settings;
    private readonly ILogger<SlaEscalationWorker> _logger;

    public SlaEscalationWorker(
        IServiceScopeFactory scopeFactory,
        SlaSettings settings,
        ILogger<SlaEscalationWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _settings = settings;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_settings.Enabled)
        {
            _logger.LogInformation("SLA escalation worker is disabled.");
            return;
        }

        var interval = TimeSpan.FromSeconds(Math.Max(10, _settings.CheckIntervalSeconds));
        _logger.LogInformation("SLA escalation worker started. Checking every {Seconds} seconds.", interval.TotalSeconds);

        using var timer = new PeriodicTimer(interval);

        try
        {
            do
            {
                await RunOnceAsync();
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException)
        {
            // The application is shutting down: normal.
        }
    }

    private async Task RunOnceAsync()
    {
        try
        {
            // A fresh scope per run gives us fresh scoped services (DbContext, repositories).
            using var scope = _scopeFactory.CreateScope();
            var escalation = scope.ServiceProvider.GetRequiredService<ISlaEscalationService>();

            var breaches = await escalation.RunAsync();

            if (breaches > 0)
            {
                _logger.LogWarning("SLA escalation: {Count} breach(es) detected and notified.", breaches);
            }
        }
        catch (Exception ex)
        {
            // One failed run must never stop the worker.
            _logger.LogError(ex, "SLA escalation run failed.");
        }
    }
}