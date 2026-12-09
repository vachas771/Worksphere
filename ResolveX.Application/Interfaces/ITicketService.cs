using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Tickets;

namespace ResolveX.Application.Interfaces;

public interface ITicketService
{
    Task<TicketDetailDto> CreateAsync(CreateTicketDto request);
    Task<PagedResponse<TicketListItemDto>> GetMyTicketsAsync(TicketListQueryDto query);
    Task<PagedResponse<TicketListItemDto>> GetAuthorizedTicketsAsync(TicketListQueryDto query);
    Task<TicketDetailDto> GetByIdAsync(int id);
}