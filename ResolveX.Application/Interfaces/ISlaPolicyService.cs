using ResolveX.Application.DTOs.Sla;
using ResolveX.Core.Enums;

namespace ResolveX.Application.Interfaces;

public interface ISlaPolicyService
{
    Task<IReadOnlyList<SlaPolicyDto>> GetAllAsync();
    Task<SlaPolicyDto> UpdateAsync(TicketPriority priority, UpdateSlaPolicyDto request);

    /// <summary>The deadlines for a ticket of this priority, counted from the given moment. Null if no policy exists.</summary>
    Task<SlaTargets?> GetTargetsAsync(TicketPriority priority, DateTime fromUtc);
}