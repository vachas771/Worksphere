using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Core.Constants;
using ResolveX.Core.Enums;
using ResolveX.Core.Rules;

namespace ResolveX.Application.Services;

// Another part of TicketService: tells the UI which actions are available to the caller.
public partial class TicketService
{
    public async Task<TicketActionsDto> GetActionsAsync(int id)
    {
        var ticket = await _tickets.GetByIdWithDetailsAsync(id)
            ?? throw new NotFoundException($"Ticket with id {id} was not found.");

        if (!await CanViewAsync(ticket))
        {
            throw new ForbiddenException("You do not have permission to view this ticket.");
        }

        var userId = _currentUser.UserId;
        var isCreator = ticket.CreatedByUserId == userId;
        var canManage = await CanManageAsync(ticket);
        var isSupportRole = _currentUser.IsInRole(Roles.ITSupport) || _currentUser.IsInRole(Roles.HRAdmin);
        var isOpen = ticket.Status != TicketStatus.Closed;

        var canAssign = canManage && TicketWorkflow.CanBeAssigned(ticket.Status);

        var statusChanges = canManage && ticket.AssignedToUserId is not null
            ? TicketWorkflow.GetAllowedNext(ticket.Status)
                .Where(s => s is TicketStatus.InProgress or TicketStatus.OnHold or TicketStatus.Resolved)
                .ToList()
            : new List<TicketStatus>();

        var withinReopenWindow = ticket.ResolvedAt.HasValue
            && (DateTime.UtcNow - ticket.ResolvedAt.Value).TotalDays <= TicketWorkflow.ReopenWindowDays;

        var isFinished = ticket.Status is TicketStatus.Resolved or TicketStatus.Closed;

        return new TicketActionsDto
        {
            CanAssign = canAssign,
            CanAccept = canAssign && isSupportRole && ticket.AssignedToUserId is null,
            AllowedStatusChanges = statusChanges,
            CanClose = ticket.Status == TicketStatus.Resolved && (isCreator || canManage),

            // Staff: resolved or closed tickets. The requester: only resolved ones, within the window.
            CanReopen = canManage
                ? TicketWorkflow.CanTransition(ticket.Status, TicketStatus.Reopened)
                : isCreator && ticket.Status == TicketStatus.Resolved && withinReopenWindow,

            CanComment = isOpen,
            CanAddInternalNote = canManage && isOpen,
            CanAddAttachment = isOpen,
            CanRate = isCreator && isFinished && !await _tickets.HasFeedbackAsync(id)
        };
    }
}