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
        /// <summary>Active staff of the ticket's department who can be assigned to it.</summary>
    [HttpGet("{id:int}/assignable-staff")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(IReadOnlyList<StaffMemberDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAssignableStaff(int id)
    {
        return Ok(await _ticketService.GetAssignableStaffAsync(id));
    }

    /// <summary>Assigns (or reassigns) the ticket to a staff member of its department.</summary>
    [HttpPost("{id:int}/assign")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Assign(int id, [FromBody] AssignTicketDto request)
    {
        return Ok(await _ticketService.AssignAsync(id, request));
    }

    /// <summary>The caller takes an unassigned ticket of their department.</summary>
    [HttpPost("{id:int}/accept")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Accept(int id)
    {
        return Ok(await _ticketService.AcceptAsync(id));
    }

    /// <summary>Sets InProgress, OnHold (notes required) or Resolved (resolutionNotes required).</summary>
    [HttpPut("{id:int}/status")]
    [Authorize(Roles = Roles.SupportStaff)]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateTicketStatusDto request)
    {
        return Ok(await _ticketService.UpdateStatusAsync(id, request));
    }

    /// <summary>Closes a resolved ticket. Allowed for its creator and for staff who manage it.</summary>
    [HttpPost("{id:int}/close")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Close(int id)
    {
        return Ok(await _ticketService.CloseAsync(id));
    }

    /// <summary>Reopens a ticket. The creator: resolved tickets within 7 days. Staff: resolved or closed.</summary>
    [HttpPost("{id:int}/reopen")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Reopen(int id, [FromBody] ReopenTicketDto request)
    {
        return Ok(await _ticketService.ReopenAsync(id, request));
    }
    /// <summary>The ticket's audit trail (who changed what, and when).</summary>
    [HttpGet("{id:int}/history")]
    [ProducesResponseType(typeof(IReadOnlyList<TicketHistoryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHistory(int id)
    {
        return Ok(await _ticketService.GetHistoryAsync(id));
    }

    /// <summary>
    /// Which actions the caller may take on this ticket now (assign, accept, change status, close,
    /// reopen, comment, internal note, attach, rate). The server still enforces every rule.
    /// </summary>
    [HttpGet("{id:int}/actions")]
    [ProducesResponseType(typeof(TicketActionsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetActions(int id)
    {
        return Ok(await _ticketService.GetActionsAsync(id));
    }
}