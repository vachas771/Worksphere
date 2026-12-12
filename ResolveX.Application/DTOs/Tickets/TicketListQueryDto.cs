using System.ComponentModel.DataAnnotations;
using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Tickets;

/// <summary>Query-string options for ticket lists, e.g. ?status=InProgress&amp;sortBy=priority&amp;page=2</summary>
public class TicketListQueryDto
{
    // Filters
    [EnumDataType(typeof(TicketStatus))]
    public TicketStatus? Status { get; set; }

    [EnumDataType(typeof(TicketPriority))]
    public TicketPriority? Priority { get; set; }

    public int? CategoryId { get; set; }
    public int? DepartmentId { get; set; }
    public string? AssignedToUserId { get; set; }

    [StringLength(100)]
    public string? Search { get; set; }

    // Sorting: createdAt | updatedAt | dueDate | priority | ticketNumber | title
    [StringLength(30)]
    public string SortBy { get; set; } = "createdAt";

    [RegularExpression("^(?i)(asc|desc)$", ErrorMessage = "SortDirection must be 'asc' or 'desc'.")]
    public string SortDirection { get; set; } = "desc";

    // Paging
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
    /// <summary>true = only tickets that breached an SLA, false = only tickets that did not.</summary>
    public bool? SlaBreached { get; set; }

    /// <summary>Only tickets about this asset.</summary>
    public int? AssetId { get; set; }
}