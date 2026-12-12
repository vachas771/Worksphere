using ResolveX.Core.Entities;

namespace ResolveX.Application.Services;

// Another part of TicketService: view/manage rules are delegated to the shared access service.
public partial class TicketService
{
    private Task<bool> CanViewAsync(Ticket ticket) => _access.CanViewAsync(ticket);

    private Task<bool> CanManageAsync(Ticket ticket) => _access.CanManageAsync(ticket);
}