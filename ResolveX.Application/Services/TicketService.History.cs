using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;

namespace ResolveX.Application.Services;

// Third part of TicketService: reading the audit trail.
public partial class TicketService
{
    public async Task<IReadOnlyList<TicketHistoryDto>> GetHistoryAsync(int id)
    {
        var ticket = await _tickets.GetByIdWithDetailsAsync(id)
            ?? throw new NotFoundException($"Ticket with id {id} was not found.");

        if (!await CanViewAsync(ticket))
        {
            throw new ForbiddenException("You do not have permission to view this ticket.");
        }

        var entries = await _tickets.GetHistoryAsync(id);

        return entries.Select(h => new TicketHistoryDto
        {
            Id = h.Id,
            Action = h.Action,
            OldValue = h.OldValue,
            NewValue = h.NewValue,
            Notes = h.Notes,
            ChangedByName = h.ChangedBy.FullName,
            CreatedAt = h.CreatedAt
        }).ToList();
    }
}