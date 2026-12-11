using ResolveX.Core.Enums;

namespace ResolveX.Core.Entities;

/// <summary>The time targets for one ticket priority. There is exactly one policy per priority.</summary>
public class SlaPolicy
{
    public int Id { get; set; }
    public TicketPriority Priority { get; set; }

    /// <summary>Minutes allowed until staff first respond.</summary>
    public int ResponseMinutes { get; set; }

    /// <summary>Minutes allowed until the ticket is resolved.</summary>
    public int ResolutionMinutes { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}