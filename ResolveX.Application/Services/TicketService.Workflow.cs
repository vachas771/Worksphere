using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Models;
using ResolveX.Core.Rules;

namespace ResolveX.Application.Services;

// Second half of TicketService (see TicketService.cs): assignment and workflow.
public partial class TicketService
{
    public async Task<IReadOnlyList<StaffMemberDto>> GetAssignableStaffAsync(int id)
    {
        var ticket = await _tickets.GetByIdWithDetailsAsync(id)
            ?? throw new NotFoundException($"Ticket with id {id} was not found.");

        await EnsureCanManageAsync(ticket);

        var staff = await _users.GetActiveStaffByDepartmentAsync(ticket.DepartmentId);

        return staff.Select(s => new StaffMemberDto
        {
            Id = s.Id,
            FullName = s.FullName,
            Email = s.Email,
            Roles = s.Roles
        }).ToList();
    }

    public async Task<TicketDetailDto> AssignAsync(int id, AssignTicketDto request)
    {
        var ticket = await GetTicketForUpdateAsync(id);
        await EnsureCanManageAsync(ticket);
        EnsureAssignable(ticket);

        var assignee = await _users.GetSummaryAsync(request.AssigneeUserId.Trim())
            ?? throw new BadRequestException("The selected user does not exist.");

        ValidateAssignee(ticket, assignee);

        if (ticket.AssignedToUserId == assignee.Id)
        {
            throw new ConflictException("The ticket is already assigned to this user.");
        }

        return await SaveAssignmentAsync(ticket, assignee);
    }

    public async Task<TicketDetailDto> AcceptAsync(int id)
    {
        var ticket = await GetTicketForUpdateAsync(id);
        await EnsureCanManageAsync(ticket);
        EnsureAssignable(ticket);

        if (ticket.AssignedToUserId is not null)
        {
            throw new ConflictException(ticket.AssignedToUserId == _currentUser.UserId
                ? "This ticket is already assigned to you."
                : "This ticket is already assigned. Ask a colleague in your department to reassign it.");
        }

        var me = await _users.GetSummaryAsync(_currentUser.UserId)
            ?? throw new ForbiddenException("Your account could not be found.");

        ValidateAssignee(ticket, me);

        return await SaveAssignmentAsync(ticket, me);
    }

    public async Task<TicketDetailDto> UpdateStatusAsync(int id, UpdateTicketStatusDto request)
    {
        var ticket = await GetTicketForUpdateAsync(id);
        await EnsureCanManageAsync(ticket);

        var target = request.Status;

        if (target is not (TicketStatus.InProgress or TicketStatus.OnHold or TicketStatus.Resolved))
        {
            throw new BadRequestException(
                "This endpoint only sets InProgress, OnHold or Resolved. " +
                "Use /assign, /accept, /close or /reopen for other changes.");
        }

        EnsureTransition(ticket.Status, target);

        if (ticket.AssignedToUserId is null)
        {
            throw new ConflictException("Assign the ticket to a staff member before changing its status.");
        }

        if (target == TicketStatus.OnHold && string.IsNullOrWhiteSpace(request.Notes))
        {
            throw new BadRequestException("Please give a reason for putting the ticket on hold (notes).");
        }

        if (target == TicketStatus.Resolved && string.IsNullOrWhiteSpace(request.ResolutionNotes))
        {
            throw new BadRequestException("Resolution notes are required to resolve a ticket.");
        }

        var oldStatus = ticket.Status;
        var now = DateTime.UtcNow;

        ticket.Status = target;
        ticket.UpdatedAt = now;
        ticket.FirstRespondedAt ??= now;   // changing the status counts as the first response

        string? historyNotes = request.Notes?.Trim();

        if (target == TicketStatus.Resolved)
        {
            ticket.ResolvedAt = now;
            ticket.ResolutionNotes = request.ResolutionNotes!.Trim();
            historyNotes = ticket.ResolutionNotes;
        }

        var history = new List<TicketHistory>
        {
            NewHistory(TicketHistoryAction.StatusChanged, oldStatus.ToString(), target.ToString(), historyNotes)
        };

        return await SaveAndReloadAsync(ticket, history);
    }

    public async Task<TicketDetailDto> CloseAsync(int id)
    {
        var ticket = await GetTicketForUpdateAsync(id);

        var isCreator = ticket.CreatedByUserId == _currentUser.UserId;
        if (!isCreator && !await CanManageAsync(ticket))
        {
            throw new ForbiddenException("You do not have permission to close this ticket.");
        }

        EnsureTransition(ticket.Status, TicketStatus.Closed);

        var oldStatus = ticket.Status;
        ticket.Status = TicketStatus.Closed;
        ticket.UpdatedAt = DateTime.UtcNow;

        var history = new List<TicketHistory>
        {
            NewHistory(TicketHistoryAction.Closed, oldStatus.ToString(), TicketStatus.Closed.ToString(),
                isCreator ? "Closed by the requester." : "Closed by support staff.")
        };

        return await SaveAndReloadAsync(ticket, history);
    }

    public async Task<TicketDetailDto> ReopenAsync(int id, ReopenTicketDto request)
    {
        var ticket = await GetTicketForUpdateAsync(id);

        var isCreator = ticket.CreatedByUserId == _currentUser.UserId;
        var canManage = await CanManageAsync(ticket);

        if (!isCreator && !canManage)
        {
            throw new ForbiddenException("You do not have permission to reopen this ticket.");
        }

        EnsureTransition(ticket.Status, TicketStatus.Reopened);

        // Staff may reopen resolved or closed tickets. The requester has tighter limits.
        if (!canManage)
        {
            if (ticket.Status != TicketStatus.Resolved)
            {
                throw new ForbiddenException(
                    "A closed ticket can only be reopened by support staff. Please create a new ticket or contact support.");
            }

            var daysSinceResolved = ticket.ResolvedAt.HasValue
                ? (DateTime.UtcNow - ticket.ResolvedAt.Value).TotalDays
                : double.MaxValue;

            if (daysSinceResolved > TicketWorkflow.ReopenWindowDays)
            {
                throw new ConflictException(
                    $"A resolved ticket can only be reopened within {TicketWorkflow.ReopenWindowDays} days of its resolution.");
            }
        }

        var oldStatus = ticket.Status;
        ticket.Status = TicketStatus.Reopened;
        ticket.ResolvedAt = null;
        // A reopened ticket gets a fresh resolution deadline (the response target is not repeated).
        var targets = await _sla.GetTargetsAsync(ticket.Priority, DateTime.UtcNow);
        if (targets is not null)
        {
            ticket.DueDate = targets.ResolutionDueUtc;
        }

        ticket.ResolutionBreachedAt = null;
        ticket.UpdatedAt = DateTime.UtcNow;

        var history = new List<TicketHistory>
        {
            NewHistory(TicketHistoryAction.Reopened, oldStatus.ToString(), TicketStatus.Reopened.ToString(),
                request.Reason.Trim())
        };

        return await SaveAndReloadAsync(ticket, history);
    }

    // ---------------------------------------------------------------- helpers

    private async Task<Ticket> GetTicketForUpdateAsync(int id)
    {
        return await _tickets.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Ticket with id {id} was not found.");
    }

    /// <summary>Can this user work on the ticket (assign, change status)?</summary>
    private async Task<bool> CanManageAsync(Ticket ticket)
    {
        var userId = _currentUser.UserId;

        if (_currentUser.IsInRole(Roles.SuperAdmin)) return true;
        if (ticket.AssignedToUserId == userId) return true;

        if (_currentUser.IsInRole(Roles.ITSupport) || _currentUser.IsInRole(Roles.HRAdmin))
        {
            var departmentId = await _users.GetDepartmentIdAsync(userId);
            return departmentId.HasValue && departmentId.Value == ticket.DepartmentId;
        }

        return false;
    }

    private async Task EnsureCanManageAsync(Ticket ticket)
    {
        if (!await CanManageAsync(ticket))
        {
            throw new ForbiddenException("You do not have permission to manage this ticket.");
        }
    }

    private static void EnsureAssignable(Ticket ticket)
    {
        if (!TicketWorkflow.CanBeAssigned(ticket.Status))
        {
            throw new ConflictException($"A ticket with status '{ticket.Status}' cannot be assigned.");
        }
    }

    private static void EnsureTransition(TicketStatus from, TicketStatus to)
    {
        if (!TicketWorkflow.CanTransition(from, to))
        {
            var allowed = TicketWorkflow.GetAllowedNext(from);
            throw new ConflictException(
                $"Cannot change the status from {from} to {to}. " +
                $"Allowed next statuses: {(allowed.Count == 0 ? "none" : string.Join(", ", allowed))}.");
        }
    }

    /// <summary>The assignee must be an active support staff member of the ticket's own department.</summary>
    private static void ValidateAssignee(Ticket ticket, UserSummary assignee)
    {
        if (!assignee.IsActive)
        {
            throw new BadRequestException("The selected user's account is inactive.");
        }

        var isSupportStaff = assignee.Roles.Contains(Roles.ITSupport) || assignee.Roles.Contains(Roles.HRAdmin);
        if (!isSupportStaff)
        {
            throw new BadRequestException("The selected user is not a support staff member.");
        }

        if (assignee.DepartmentId != ticket.DepartmentId)
        {
            throw new BadRequestException(
                $"The selected user does not belong to the {ticket.Department.Name} department.");
        }
    }

    private async Task<TicketDetailDto> SaveAssignmentAsync(Ticket ticket, UserSummary assignee)
    {
        var previousAssignee = ticket.AssignedTo?.FullName ?? "Unassigned";

        var history = new List<TicketHistory>
        {
            NewHistory(TicketHistoryAction.Assigned, previousAssignee, assignee.FullName, null)
        };

        // A first assignment (or one after a reopen) also moves the ticket to "Assigned".
        if (ticket.Status is TicketStatus.PendingAssignment or TicketStatus.Reopened)
        {
            history.Add(NewHistory(TicketHistoryAction.StatusChanged,
                ticket.Status.ToString(), TicketStatus.Assigned.ToString(), null));

            ticket.Status = TicketStatus.Assigned;
        }

        ticket.AssignedToUserId = assignee.Id;
        ticket.FirstRespondedAt ??= DateTime.UtcNow;   // assigning or accepting counts as the first response
        ticket.UpdatedAt = DateTime.UtcNow;

        return await SaveAndReloadAsync(ticket, history);
    }

    private async Task<TicketDetailDto> SaveAndReloadAsync(Ticket ticket, List<TicketHistory> history)
    {
        await _tickets.UpdateAsync(ticket, history);

        var updated = await _tickets.GetByIdWithDetailsAsync(ticket.Id)
            ?? throw new NotFoundException("The ticket could not be loaded after the update.");

        return ToDetailDto(updated);
    }

    private TicketHistory NewHistory(TicketHistoryAction action, string? oldValue, string? newValue, string? notes) => new()
    {
        ChangedByUserId = _currentUser.UserId,
        Action = action,
        OldValue = oldValue,
        NewValue = newValue,
        Notes = notes
    };
}