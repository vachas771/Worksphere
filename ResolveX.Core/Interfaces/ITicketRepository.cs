using ResolveX.Core.Entities;
using ResolveX.Core.Models;

namespace ResolveX.Core.Interfaces;

public interface ITicketRepository
{
    Task AddAsync(Ticket ticket, IEnumerable<TicketHistory> history);

    /// <summary>Read-only ticket with category, department, creator and assignee.</summary>
    Task<Ticket?> GetByIdWithDetailsAsync(int id);

    /// <summary>Tracked ticket (department and assignee loaded) for changing.</summary>
    Task<Ticket?> GetByIdForUpdateAsync(int id);

    /// <summary>Saves the changes made to a tracked ticket together with its new history entries.</summary>
    Task UpdateAsync(Ticket ticket, IEnumerable<TicketHistory> history);

    Task<(List<Ticket> Items, int TotalCount)> GetPagedAsync(TicketFilter filter);
    /// <summary>All history entries of a ticket, oldest first, with who made each change.</summary>
    Task<List<TicketHistory>> GetHistoryAsync(int ticketId);
        /// <summary>Open tickets past an SLA deadline that has not been flagged yet (tracked, so they can be updated).</summary>
    Task<List<Ticket>> GetEscalationCandidatesAsync(DateTime nowUtc);

    /// <summary>Saves the breach flags set on tracked tickets together with their new notifications.</summary>
    Task SaveEscalationAsync(IEnumerable<Notification> notifications);

    /// <summary>Records the first staff response, only if none was recorded before.</summary>
    Task MarkFirstRespondedAsync(int ticketId, DateTime whenUtc);

    /// <summary>Has the requester already rated this ticket?</summary>
    Task<bool> HasFeedbackAsync(int ticketId);
}