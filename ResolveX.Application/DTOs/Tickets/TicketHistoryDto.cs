using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Tickets;

public class TicketHistoryDto
{
    public int Id { get; set; }
    public TicketHistoryAction Action { get; set; }
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public string? Notes { get; set; }
    public string ChangedByName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}