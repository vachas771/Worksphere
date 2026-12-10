using ResolveX.Core.Enums;

namespace ResolveX.Core.Rules;

/// <summary>The single source of truth for which ticket status changes are allowed.</summary>
public static class TicketWorkflow
{
    /// <summary>The requester may reopen a resolved ticket within this many days.</summary>
    public const int ReopenWindowDays = 7;

    private static readonly Dictionary<TicketStatus, TicketStatus[]> Transitions = new()
    {
        [TicketStatus.Created] = new[] { TicketStatus.PendingAssignment },
        [TicketStatus.PendingAssignment] = new[] { TicketStatus.Assigned },
        [TicketStatus.Assigned] = new[] { TicketStatus.InProgress, TicketStatus.OnHold, TicketStatus.PendingAssignment },
        [TicketStatus.InProgress] = new[] { TicketStatus.OnHold, TicketStatus.Resolved },
        [TicketStatus.OnHold] = new[] { TicketStatus.InProgress },
        [TicketStatus.Resolved] = new[] { TicketStatus.Closed, TicketStatus.Reopened },
        [TicketStatus.Closed] = new[] { TicketStatus.Reopened },
        [TicketStatus.Reopened] = new[] { TicketStatus.Assigned, TicketStatus.InProgress, TicketStatus.PendingAssignment }
    };

    public static bool CanTransition(TicketStatus from, TicketStatus to) =>
        Transitions.TryGetValue(from, out var allowed) && allowed.Contains(to);

    public static IReadOnlyList<TicketStatus> GetAllowedNext(TicketStatus from) =>
        Transitions.TryGetValue(from, out var allowed) ? allowed : Array.Empty<TicketStatus>();

    /// <summary>Tickets that are still being worked on can be (re)assigned.</summary>
    public static bool CanBeAssigned(TicketStatus status) =>
        status is TicketStatus.PendingAssignment
            or TicketStatus.Assigned
            or TicketStatus.InProgress
            or TicketStatus.OnHold
            or TicketStatus.Reopened;
}