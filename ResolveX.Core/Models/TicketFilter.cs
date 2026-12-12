using ResolveX.Core.Enums;

namespace ResolveX.Core.Models;

/// <summary>Everything the repository needs to build a ticket list query.</summary>
public class TicketFilter
{
    // ----- Scope: set by the SERVICE from the caller's role, never from the client -----
    public string? RestrictToCreatorId { get; set; }
    public int? RestrictToDepartmentId { get; set; }

    // ----- Optional filters chosen by the client -----
    public TicketStatus? Status { get; set; }
    public TicketPriority? Priority { get; set; }
    public int? CategoryId { get; set; }
    public int? DepartmentId { get; set; }
    public string? AssignedToUserId { get; set; }
    public string? Search { get; set; }
    public bool? SlaBreached { get; set; }

    // ----- Sorting and paging -----
    public string SortBy { get; set; } = "createdAt";
    public bool Descending { get; set; } = true;
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public int? AssetId { get; set; }
}