using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Sla;
using ResolveX.Application.Interfaces;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/sla-policies")]
[Authorize(Roles = "SuperAdmin")]
public class SlaPoliciesController : ControllerBase
{
    private readonly ISlaService _slaService;

    public SlaPoliciesController(ISlaService slaService) => _slaService = slaService;

    [HttpGet]
    public async Task<ActionResult<List<SlaPolicyDto>>> GetAll() =>
        Ok(await _slaService.GetPoliciesAsync());

    [HttpPut("{id:int}")]
    public async Task<ActionResult<SlaPolicyDto>> Update(int id, [FromBody] UpdateSlaPolicyDto dto)
    {
        var result = await _slaService.UpdatePolicyAsync(id, dto);
        return result is null ? NotFound(new { message = "SLA policy not found." }) : Ok(result);
    }

    // Manual trigger so you can test escalation without waiting 5 minutes
    [HttpPost("check-now")]
    public async Task<IActionResult> CheckNow(CancellationToken ct)
    {
        var count = await _slaService.CheckBreachesAsync(ct);
        return Ok(new { flaggedTickets = count });
    }
}