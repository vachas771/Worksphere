using ResolveX.Core.Enums;

namespace ResolveX.Core.Entities;

public class Ticket
{
    public int Id { get; set; }

    /// <summary>Human-readable number such as RX-2026-000001.</summary>
    public string TicketNumber { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    public string CreatedByUserId { get; set; } = string.Empty;
    public ApplicationUser CreatedBy { get; set; } = null!;

    public string? AssignedToUserId { get; set; }
    public ApplicationUser? AssignedTo { get; set; }

    /// <summary>The department responsible for resolving this ticket.</summary>
    public int DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    /// <summary>Optional: the company asset the problem relates to.</summary>
    public int? AssetId { get; set; }
    public Asset? Asset { get; set; }

    public TicketPriority Priority { get; set; } = TicketPriority.Medium;
    public TicketStatus Status { get; set; } = TicketStatus.Created;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    /// <summary>SLA resolution deadline.</summary>
    public DateTime? DueDate { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? ResolutionNotes { get; set; }

    // ----- SLA tracking (Phase 10) -----

    /// <summary>SLA deadline for the first staff response.</summary>
    public DateTime? ResponseDueDate { get; set; }

    /// <summary>When staff first responded (null = not yet).</summary>
    public DateTime? FirstRespondedAt { get; set; }

    /// <summary>When the response deadline was found breached (null = not breached). Set once.</summary>
    public DateTime? ResponseBreachedAt { get; set; }

    /// <summary>When the resolution deadline was found breached (null = not breached). Set once.</summary>
    public DateTime? ResolutionBreachedAt { get; set; }

    public ICollection<Comment> Comments { get; set; } = new List<Comment>();
    public ICollection<TicketHistory> History { get; set; } = new List<TicketHistory>();
    public ICollection<Attachment> Attachments { get; set; } = new List<Attachment>();
    public Feedback? Feedback { get; set; }
    public bool? SlaBreached { get; set; }
    /// <summary>Increases on every change. Used to detect two people editing the same ticket at once.</summary>
    public int Version { get; set; }
}