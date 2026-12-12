using ResolveX.Core.Entities;

namespace ResolveX.Application.Interfaces;

public interface ITicketAccessService
{
    /// <summary>Loads the ticket, or throws 404 (missing) / 403 (not allowed to view it).</summary>
    Task<Ticket> GetTicketForViewAsync(int ticketId);

    /// <summary>The requester, or anyone who can manage the ticket.</summary>
    Task<bool> CanViewAsync(Ticket ticket);

    /// <summary>Support staff of the ticket's department, its assignee, or a Super Admin.</summary>
    Task<bool> CanManageAsync(Ticket ticket);
}