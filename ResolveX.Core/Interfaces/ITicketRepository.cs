using ResolveX.Core.Entities;
using ResolveX.Core.Models;

namespace ResolveX.Core.Interfaces;

public interface ITicketRepository
{
    /// <summary>Saves a new ticket, gives it its ticket number and writes its first history entries (one transaction).</summary>
    Task AddAsync(Ticket ticket, IEnumerable<TicketHistory> history);

    /// <summary>Loads a ticket with category, department, creator and assignee (read-only).</summary>
    Task<Ticket?> GetByIdWithDetailsAsync(int id);

    /// <summary>One page of tickets plus the total number of matches.</summary>
    Task<(List<Ticket> Items, int TotalCount)> GetPagedAsync(TicketFilter filter);
}