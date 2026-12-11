using ResolveX.Application.DTOs.Sla;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class SlaPolicyService : ISlaPolicyService
{
    private readonly ISlaPolicyRepository _policies;

    public SlaPolicyService(ISlaPolicyRepository policies)
    {
        _policies = policies;
    }

    public async Task<IReadOnlyList<SlaPolicyDto>> GetAllAsync()
    {
        var items = await _policies.GetAllAsync();

        // Most urgent first (Critical, High, Medium, Low).
        return items.OrderByDescending(p => (int)p.Priority).Select(ToDto).ToList();
    }

    public async Task<SlaPolicyDto> UpdateAsync(TicketPriority priority, UpdateSlaPolicyDto request)
    {
        if (request.ResolutionMinutes < request.ResponseMinutes)
        {
            throw new BadRequestException("The resolution time cannot be shorter than the response time.");
        }

        var policy = await _policies.GetByPriorityAsync(priority)
            ?? throw new NotFoundException($"No SLA policy exists for priority '{priority}'.");

        policy.ResponseMinutes = request.ResponseMinutes;
        policy.ResolutionMinutes = request.ResolutionMinutes;
        policy.UpdatedAt = DateTime.UtcNow;

        await _policies.UpdateAsync(policy);

        return ToDto(policy);
    }

    public async Task<SlaTargets?> GetTargetsAsync(TicketPriority priority, DateTime fromUtc)
    {
        var policy = await _policies.GetByPriorityAsync(priority);
        if (policy is null)
        {
            return null;
        }

        return new SlaTargets
        {
            ResponseDueUtc = fromUtc.AddMinutes(policy.ResponseMinutes),
            ResolutionDueUtc = fromUtc.AddMinutes(policy.ResolutionMinutes)
        };
    }

    private static SlaPolicyDto ToDto(SlaPolicy p) => new()
    {
        Priority = p.Priority,
        ResponseMinutes = p.ResponseMinutes,
        ResolutionMinutes = p.ResolutionMinutes,
        UpdatedAt = p.UpdatedAt
    };
}