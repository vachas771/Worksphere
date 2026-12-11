namespace ResolveX.Application.DTOs.Dashboard;

public class TrendPointDto
{
    /// <summary>The UTC day, e.g. "2026-12-11".</summary>
    public DateOnly Date { get; set; }
    public int Created { get; set; }
    public int Resolved { get; set; }
}