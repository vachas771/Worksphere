using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface IAttachmentRepository
{
    Task AddAsync(Attachment attachment, IEnumerable<TicketHistory> history);
    Task<Attachment?> GetByIdAsync(int id);
    Task<List<Attachment>> GetByTicketIdAsync(int ticketId);
    Task<int> CountByTicketAsync(int ticketId);
}