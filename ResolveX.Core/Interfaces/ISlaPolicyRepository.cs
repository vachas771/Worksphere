using ResolveX.Core.Entities;
using ResolveX.Core.Enums;

namespace ResolveX.Core.Interfaces;

public interface ISlaPolicyRepository
{
    Task<List<SlaPolicy>> GetAllAsync();
    Task<SlaPolicy?> GetByPriorityAsync(TicketPriority priority);
    Task UpdateAsync(SlaPolicy policy);
}