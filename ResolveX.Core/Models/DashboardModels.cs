namespace ResolveX.Core.Models;

/// <summary>Which tickets a dashboard query covers. Set by the service from the caller's role.</summary>
public class DashboardScope
{
    public string? RestrictToCreatorId { get; set; }
    public int? RestrictToDepartmentId { get; set; }

    /// <summary>Only tickets created on or after this moment (UTC).</summary>
    public DateTime? CreatedFromUtc { get; set; }

    /// <summary>Only tickets created before this moment (UTC, exclusive).</summary>
    public DateTime? CreatedToUtcExclusive { get; set; }
}

public class TicketTotals
{
    public int Total { get; set; }
    public int Open { get; set; }
    public int Resolved { get; set; }
    public int Unassigned { get; set; }
    public int Overdue { get; set; }
    public int SlaBreached { get; set; }
}

public class DepartmentTicketStats
{
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public int Total { get; set; }
    public int Open { get; set; }
    public int Resolved { get; set; }
    public int Overdue { get; set; }
    public int SlaBreached { get; set; }
}

public class ResolvedTicketTiming
{
    public int DepartmentId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime ResolvedAt { get; set; }
}

public class SlaStats
{
    public int ResponseTracked { get; set; }
    public int ResponseMet { get; set; }
    public int ResolutionTracked { get; set; }
    public int ResolutionMet { get; set; }
    public int UnansweredPastResponseDue { get; set; }
    public int OpenPastResolutionDue { get; set; }
}

public class StaffWorkload
{
    public string UserId { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public int OpenTickets { get; set; }
    public int OverdueTickets { get; set; }
}