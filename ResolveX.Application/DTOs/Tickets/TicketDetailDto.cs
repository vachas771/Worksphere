using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Tickets;

/// <summary>Full ticket shape. Comments, history and attachments are added in Phase 9.</summary>
public class TicketDetailDto
{
    public int Id { get; set; }
    public string TicketNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;

    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;

    public TicketPriority Priority { get; set; }
    public TicketStatus Status { get; set; }

    public string CreatedByUserId { get; set; } = string.Empty;
    public string CreatedByName { get; set; } = string.Empty;

    public string? AssignedToUserId { get; set; }
    public string? AssignedToName { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? DueDate { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? ResolutionNotes { get; set; }
    public DateTime? ResponseDueDate { get; set; }
    public DateTime? FirstRespondedAt { get; set; }
    public DateTime? ResponseBreachedAt { get; set; }
    public DateTime? ResolutionBreachedAt { get; set; }

    public int? AssetId { get; set; }
    public string? AssetTag { get; set; }
    public string? AssetName { get; set; }
}