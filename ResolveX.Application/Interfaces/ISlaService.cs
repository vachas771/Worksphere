using ResolveX.Application.DTOs.Sla;
using ResolveX.Core.Entities;

namespace ResolveX.Application.Interfaces;

public interface ISlaService
{
    Task<List<SlaPolicyDto>> GetPoliciesAsync();
    Task<SlaPolicyDto?> UpdatePolicyAsync(int id, UpdateSlaPolicyDto dto);

    // These two only modify the ticket object. YOUR code calls SaveChanges.
    Task ApplySlaAsync(Ticket ticket);
    void RecordFirstResponse(Ticket ticket);

    // Used by the background job (and a manual test endpoint). Returns the number of tickets flagged.
    Task<int> CheckBreachesAsync(CancellationToken ct = default);
}