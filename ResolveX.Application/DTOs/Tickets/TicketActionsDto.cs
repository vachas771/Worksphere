using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Tickets;

/// <summary>What the current user may do with one ticket right now (for showing or hiding buttons).</summary>
public class TicketActionsDto
{
    public bool CanAssign { get; set; }
    public bool CanAccept { get; set; }

    /// <summary>Statuses the PUT /status endpoint would accept now (InProgress, OnHold, Resolved).</summary>
    public IReadOnlyList<TicketStatus> AllowedStatusChanges { get; set; } = Array.Empty<TicketStatus>();

    public bool CanClose { get; set; }
    public bool CanReopen { get; set; }
    public bool CanComment { get; set; }
    public bool CanAddInternalNote { get; set; }
    public bool CanAddAttachment { get; set; }
    public bool CanRate { get; set; }
}