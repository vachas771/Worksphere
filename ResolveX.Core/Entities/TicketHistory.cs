using ResolveX.Core.Enums;

namespace ResolveX.Core.Entities;

public class TicketHistory
{
    public int Id { get; set; }

    public int TicketId { get; set; }
    public Ticket Ticket { get; set; } = null!;

    public string ChangedByUserId { get; set; } = string.Empty;
    public ApplicationUser ChangedBy { get; set; } = null!;

    public TicketHistoryAction Action { get; set; }
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}