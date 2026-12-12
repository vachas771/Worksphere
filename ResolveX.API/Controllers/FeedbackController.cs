using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Interfaces;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/tickets/{ticketId:int}/feedback")]
[Authorize]
public class FeedbackController : ControllerBase
{
    private readonly IFeedbackService _feedbackService;

    public FeedbackController(IFeedbackService feedbackService)
    {
        _feedbackService = feedbackService;
    }

    /// <summary>Reads the rating of a ticket. Anyone who can view the ticket may read it.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(FeedbackDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(int ticketId)
    {
        return Ok(await _feedbackService.GetAsync(ticketId));
    }

    /// <summary>Rates a resolved or closed ticket (1 to 5). Only the requester, once per ticket.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(FeedbackDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Submit(int ticketId, [FromBody] SubmitFeedbackDto request)
    {
        var created = await _feedbackService.SubmitAsync(ticketId, request);
        return CreatedAtAction(nameof(Get), new { ticketId }, created);
    }
}