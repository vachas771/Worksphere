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
}