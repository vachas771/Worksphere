using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class CommentService : ICommentService
{
    private readonly ITicketAccessService _access;
    private readonly ICommentRepository _comments;
    private readonly ITicketRepository _tickets;
    private readonly ICurrentUserService _currentUser;

    public CommentService(
        ITicketAccessService access,
        ICommentRepository comments,
        ITicketRepository tickets,
        ICurrentUserService currentUser)
    {
        _access = access;
        _comments = comments;
        _tickets = tickets;
        _currentUser = currentUser;
    }

    public async Task<CommentDto> AddAsync(int ticketId, CreateCommentDto request)
    {
        var ticket = await _access.GetTicketForViewAsync(ticketId);

        if (ticket.Status == TicketStatus.Closed)
        {
            throw new ConflictException("This ticket is closed. Reopen it to add comments.");
        }

        var canManage = await _access.CanManageAsync(ticket);

        if (request.IsInternal && !canManage)
        {
            throw new ForbiddenException("Only support staff can add internal notes.");
        }

        var userId = _currentUser.UserId;

        var comment = new Comment
        {
            TicketId = ticket.Id,
            AuthorId = userId,
            Content = request.Content.Trim(),
            IsInternal = request.IsInternal,
            CreatedAt = DateTime.UtcNow
        };

        // Internal notes leave no history entry, so history can never reveal that one exists.
        var history = new List<TicketHistory>();
        if (!request.IsInternal)
        {
            history.Add(new TicketHistory
            {
                ChangedByUserId = userId,
                Action = TicketHistoryAction.CommentAdded,
                Notes = "Comment added."
            });
        }

        await _comments.AddAsync(comment, history);

        // A public reply from staff (not the requester) is the "first response" for the SLA.
        if (!request.IsInternal && canManage && ticket.CreatedByUserId != userId)
        {
            await _tickets.MarkFirstRespondedAsync(ticket.Id, comment.CreatedAt);
        }

        var saved = await _comments.GetByIdWithAuthorAsync(comment.Id)
            ?? throw new NotFoundException("The comment could not be loaded after saving.");

        return ToDto(saved);
    }

    public async Task<IReadOnlyList<CommentDto>> GetByTicketAsync(int ticketId)
    {
        var ticket = await _access.GetTicketForViewAsync(ticketId);

        // Only people who manage the ticket may see internal notes.
        var includeInternal = await _access.CanManageAsync(ticket);

        var comments = await _comments.GetByTicketIdAsync(ticketId, includeInternal);
        return comments.Select(ToDto).ToList();
    }

    private static CommentDto ToDto(Comment c) => new()
    {
        Id = c.Id,
        TicketId = c.TicketId,
        AuthorId = c.AuthorId,
        AuthorName = c.Author.FullName,
        Content = c.Content,
        IsInternal = c.IsInternal,
        CreatedAt = c.CreatedAt
    };
}