using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/tickets")]
[Authorize]
public class TicketsController : ControllerBase
{
    private readonly ITicketService _ticketService;

    public TicketsController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    /// <summary>Creates a ticket. The department is chosen automatically from the category.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Create([FromBody] CreateTicketDto request)
    {
        var created = await _ticketService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    /// <summary>Lists the tickets the caller created (paged, filterable, sortable).</summary>
    [HttpGet("my")]
    [ProducesResponseType(typeof(PagedResponse<TicketListItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetMine([FromQuery] TicketListQueryDto query)
    {
        return Ok(await _ticketService.GetMyTicketsAsync(query));
    }

    /// <summary>
    /// Lists tickets the caller is authorised to manage: their department's tickets
    /// (ITSupport, HRAdmin) or every ticket (SuperAdmin).
    /// </summary>
    [HttpGet]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(PagedResponse<TicketListItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAuthorized([FromQuery] TicketListQueryDto query)
    {
        return Ok(await _ticketService.GetAuthorizedTicketsAsync(query));
    }

    /// <summary>Gets one ticket. Allowed for its creator, its assignee, staff of its department and SuperAdmin.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id)
    {
        return Ok(await _ticketService.GetByIdAsync(id));
    }
}