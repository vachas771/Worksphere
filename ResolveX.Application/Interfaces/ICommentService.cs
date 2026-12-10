using ResolveX.Application.DTOs.Tickets;

namespace ResolveX.Application.Interfaces;

public interface ICommentService
{
    Task<CommentDto> AddAsync(int ticketId, CreateCommentDto request);
    Task<IReadOnlyList<CommentDto>> GetByTicketAsync(int ticketId);
}