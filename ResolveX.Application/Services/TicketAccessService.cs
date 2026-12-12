using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class TicketAccessService : ITicketAccessService
{
    private readonly ITicketRepository _tickets;
    private readonly IUserRepository _users;
    private readonly ICurrentUserService _currentUser;

    public TicketAccessService(
        ITicketRepository tickets,
        IUserRepository users,
        ICurrentUserService currentUser)
    {
        _tickets = tickets;
        _users = users;
        _currentUser = currentUser;
    }

    public async Task<Ticket> GetTicketForViewAsync(int ticketId)
    {
        var ticket = await _tickets.GetByIdWithDetailsAsync(ticketId)
            ?? throw new NotFoundException($"Ticket with id {ticketId} was not found.");

        if (!await CanViewAsync(ticket))
        {
            throw new ForbiddenException("You do not have permission to access this ticket.");
        }

        return ticket;
    }

    public async Task<bool> CanViewAsync(Ticket ticket)
    {
        return ticket.CreatedByUserId == _currentUser.UserId || await CanManageAsync(ticket);
    }

    public async Task<bool> CanManageAsync(Ticket ticket)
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
}