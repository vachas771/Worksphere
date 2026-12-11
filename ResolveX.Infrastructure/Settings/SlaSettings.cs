namespace ResolveX.Infrastructure.Settings;

public class SlaSettings
{
    /// <summary>Turn the automatic breach check on or off.</summary>
    public bool Enabled { get; set; } = true;

    /// <summary>How often the breach check runs (minimum 10).</summary>
    public int CheckIntervalSeconds { get; set; } = 60;
}