namespace ResolveX.Application.DTOs.Sla;

/// <summary>The two deadlines calculated for a ticket (UTC).</summary>
public class SlaTargets
{
    public DateTime ResponseDueUtc { get; set; }
    public DateTime ResolutionDueUtc { get; set; }
}