using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface IFeedbackRepository
{
    Task<Feedback?> GetByTicketIdAsync(int ticketId);
    Task<bool> ExistsForTicketAsync(int ticketId);
    Task AddAsync(Feedback feedback, IEnumerable<TicketHistory> history);
}