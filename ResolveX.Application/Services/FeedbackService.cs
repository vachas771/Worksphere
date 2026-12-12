using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class FeedbackService : IFeedbackService
{
    private readonly ITicketAccessService _access;
    private readonly IFeedbackRepository _feedback;
    private readonly ICurrentUserService _currentUser;

    public FeedbackService(
        ITicketAccessService access,
        IFeedbackRepository feedback,
        ICurrentUserService currentUser)
    {
        _access = access;
        _feedback = feedback;
        _currentUser = currentUser;
    }

    public async Task<FeedbackDto> SubmitAsync(int ticketId, SubmitFeedbackDto request)
    {
        var ticket = await _access.GetTicketForViewAsync(ticketId);
        var userId = _currentUser.UserId;

        if (ticket.CreatedByUserId != userId)
        {
            throw new ForbiddenException("Only the person who created the ticket can rate it.");
        }

        if (ticket.Status is not (TicketStatus.Resolved or TicketStatus.Closed))
        {
            throw new ConflictException("Feedback can be given once the ticket has been resolved.");
        }

        if (await _feedback.ExistsForTicketAsync(ticketId))
        {
            throw new ConflictException("Feedback has already been submitted for this ticket.");
        }

        var feedback = new Feedback
        {
            TicketId = ticketId,
            SubmittedByUserId = userId,
            Rating = request.Rating,
            Comments = string.IsNullOrWhiteSpace(request.Comments) ? null : request.Comments.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        var history = new List<TicketHistory>
        {
            new()
            {
                ChangedByUserId = userId,
                Action = TicketHistoryAction.FeedbackSubmitted,
                Notes = $"Rated {request.Rating} out of 5."
            }
        };

        await _feedback.AddAsync(feedback, history);

        var saved = await _feedback.GetByTicketIdAsync(ticketId)
            ?? throw new NotFoundException("The feedback could not be loaded after saving.");

        return ToDto(saved);
    }

    public async Task<FeedbackDto> GetAsync(int ticketId)
    {
        await _access.GetTicketForViewAsync(ticketId);

        var feedback = await _feedback.GetByTicketIdAsync(ticketId)
            ?? throw new NotFoundException("No feedback has been submitted for this ticket yet.");

        return ToDto(feedback);
    }

    private static FeedbackDto ToDto(Feedback f) => new()
    {
        Id = f.Id,
        TicketId = f.TicketId,
        Rating = f.Rating,
        Comments = f.Comments,
        SubmittedByName = f.SubmittedBy.FullName,
        CreatedAt = f.CreatedAt
    };
}