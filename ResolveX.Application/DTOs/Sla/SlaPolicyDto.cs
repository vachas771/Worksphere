using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Sla;

public class SlaPolicyDto
{
    public TicketPriority Priority { get; set; }
    public int ResponseMinutes { get; set; }
    public int ResolutionMinutes { get; set; }
    public DateTime UpdatedAt { get; set; }
}