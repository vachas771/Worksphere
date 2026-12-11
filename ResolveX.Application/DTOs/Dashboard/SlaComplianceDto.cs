namespace ResolveX.Application.DTOs.Dashboard;

public class SlaComplianceDto
{
    /// <summary>Tickets whose response outcome is known (answered, or deadline passed).</summary>
    public int ResponseTracked { get; set; }
    public int ResponseMet { get; set; }

    /// <summary>Percent answered in time. Null when there is nothing to measure yet.</summary>
    public double? ResponseCompliancePercent { get; set; }

    public int ResolutionTracked { get; set; }
    public int ResolutionMet { get; set; }
    public double? ResolutionCompliancePercent { get; set; }

    /// <summary>Open tickets that are still unanswered and past their response deadline.</summary>
    public int UnansweredPastResponseDue { get; set; }

    /// <summary>Open tickets past their resolution deadline.</summary>
    public int OpenPastResolutionDue { get; set; }
}