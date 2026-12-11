using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Dashboard;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    /// <summary>Ticket totals and breakdowns. Employees see their own tickets, staff their department, Super Admin everything.</summary>
    [HttpGet("summary")]
    [ProducesResponseType(typeof(DashboardSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetSummary([FromQuery] DashboardQueryDto query)
    {
        return Ok(await _dashboardService.GetSummaryAsync(query));
    }

    /// <summary>Statistics per department. Staff see their own department only.</summary>
    [HttpGet("departments")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(IReadOnlyList<DepartmentStatsDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDepartments([FromQuery] DashboardQueryDto query)
    {
        return Ok(await _dashboardService.GetDepartmentStatsAsync(query));
    }

    /// <summary>Tickets created and resolved per day (UTC). Default: the last 30 days.</summary>
    [HttpGet("trend")]
    [ProducesResponseType(typeof(IReadOnlyList<TrendPointDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetTrend([FromQuery] DashboardQueryDto query)
    {
        return Ok(await _dashboardService.GetTrendAsync(query));
    }

    /// <summary>SLA compliance percentages and current overdue counts.</summary>
    [HttpGet("sla")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(SlaComplianceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetSla([FromQuery] DashboardQueryDto query)
    {
        return Ok(await _dashboardService.GetSlaComplianceAsync(query));
    }

    /// <summary>Open and overdue tickets per assigned staff member (current state; dates are ignored).</summary>
    [HttpGet("workload")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(IReadOnlyList<StaffWorkloadDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetWorkload([FromQuery] DashboardQueryDto query)
    {
        return Ok(await _dashboardService.GetWorkloadAsync(query));
    }
}