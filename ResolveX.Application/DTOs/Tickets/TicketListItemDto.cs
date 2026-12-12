using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Tickets;

/// <summary>Compact ticket shape used in lists.</summary>
public class TicketListItemDto
{
    public int Id { get; set; }
    public string TicketNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public TicketPriority Priority { get; set; }
    public TicketStatus Status { get; set; }
    public string CreatedByName { get; set; } = string.Empty;
    public string? AssignedToName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? DueDate { get; set; }

    public DateTime? ResponseDueDate { get; set; }
    public bool SlaBreached { get; set; }

    public string? AssetTag { get; set; }
}