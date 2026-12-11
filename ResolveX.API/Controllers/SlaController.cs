using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Sla;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Enums;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/sla")]
[Authorize]
public class SlaController : ControllerBase
{
    private readonly ISlaPolicyService _policyService;
    private readonly ISlaEscalationService _escalationService;

    public SlaController(ISlaPolicyService policyService, ISlaEscalationService escalationService)
    {
        _policyService = policyService;
        _escalationService = escalationService;
    }

    /// <summary>The response and resolution targets for each priority.</summary>
    [HttpGet("policies")]
    [ProducesResponseType(typeof(IReadOnlyList<SlaPolicyDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPolicies()
    {
        return Ok(await _policyService.GetAllAsync());
    }

    /// <summary>Changes the targets for one priority. Affects new tickets only. Super Admin only.</summary>
    [HttpPut("policies/{priority}")]
    [Authorize(Roles = Roles.SuperAdmin)]
    [ProducesResponseType(typeof(SlaPolicyDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdatePolicy(TicketPriority priority, [FromBody] UpdateSlaPolicyDto request)
    {
        return Ok(await _policyService.UpdateAsync(priority, request));
    }

    /// <summary>Runs the SLA breach check right now (the background worker does this every minute). Super Admin only.</summary>
    [HttpPost("escalations/run")]
    [Authorize(Roles = Roles.SuperAdmin)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> RunEscalations()
    {
        var breaches = await _escalationService.RunAsync();
        return Ok(new { breachesFound = breaches });
    }
}