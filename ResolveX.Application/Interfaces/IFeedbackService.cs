using ResolveX.Application.DTOs.Tickets;

namespace ResolveX.Application.Interfaces;

public interface IFeedbackService
{
    Task<FeedbackDto> SubmitAsync(int ticketId, SubmitFeedbackDto request);
    Task<FeedbackDto> GetAsync(int ticketId);
}