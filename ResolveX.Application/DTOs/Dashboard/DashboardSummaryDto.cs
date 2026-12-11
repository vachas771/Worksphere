namespace ResolveX.Application.DTOs.Dashboard;

public class DashboardSummaryDto
{
    public int TotalTickets { get; set; }
    public int OpenTickets { get; set; }
    public int ResolvedTickets { get; set; }
    public int UnassignedTickets { get; set; }
    public int OverdueTickets { get; set; }
    public int SlaBreachedTickets { get; set; }

    /// <summary>Null when no ticket has been resolved yet.</summary>
    public double? AverageResolutionHours { get; set; }

    public IReadOnlyList<CountItemDto> ByStatus { get; set; } = Array.Empty<CountItemDto>();
    public IReadOnlyList<CountItemDto> OpenByPriority { get; set; } = Array.Empty<CountItemDto>();
}