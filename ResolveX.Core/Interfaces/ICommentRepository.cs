using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface ICommentRepository
{
    Task AddAsync(Comment comment, IEnumerable<TicketHistory> history);
    Task<Comment?> GetByIdWithAuthorAsync(int id);
    Task<List<Comment>> GetByTicketIdAsync(int ticketId, bool includeInternal);
}