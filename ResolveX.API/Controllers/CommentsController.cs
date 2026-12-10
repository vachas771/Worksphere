using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Interfaces;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/tickets/{ticketId:int}/comments")]
[Authorize]
public class CommentsController : ControllerBase
{
    private readonly ICommentService _commentService;

    public CommentsController(ICommentService commentService)
    {
        _commentService = commentService;
    }

    /// <summary>Lists comments. Internal notes are included only for staff who manage the ticket.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CommentDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAll(int ticketId)
    {
        return Ok(await _commentService.GetByTicketAsync(ticketId));
    }

    /// <summary>Adds a comment. Set isInternal=true for a staff-only note.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(CommentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Add(int ticketId, [FromBody] CreateCommentDto request)
    {
        var created = await _commentService.AddAsync(ticketId, request);
        return CreatedAtAction(nameof(GetAll), new { ticketId }, created);
    }
}