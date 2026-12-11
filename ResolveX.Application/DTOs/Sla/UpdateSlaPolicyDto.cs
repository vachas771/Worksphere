using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Sla;

public class UpdateSlaPolicyDto
{
    /// <summary>Allowed time to first response, in minutes (1 minute to 30 days).</summary>
    [Range(1, 43200)]
    public int ResponseMinutes { get; set; }

    /// <summary>Allowed time to resolution, in minutes (up to 90 days). Must not be below ResponseMinutes.</summary>
    [Range(1, 129600)]
    public int ResolutionMinutes { get; set; }
}