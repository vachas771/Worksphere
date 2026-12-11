namespace ResolveX.Application.DTOs.Dashboard;

/// <summary>Query string options shared by all dashboard endpoints, e.g. ?from=2026-12-01&amp;to=2026-12-31</summary>
public class DashboardQueryDto
{
    /// <summary>First creation date to include (UTC date). Empty = no lower limit.</summary>
    public DateTime? From { get; set; }

    /// <summary>Last creation date to include, inclusive (UTC date). Empty = no upper limit.</summary>
    public DateTime? To { get; set; }

    /// <summary>Narrow the numbers to one department (Super Admin; staff may only name their own).</summary>
    public int? DepartmentId { get; set; }
}