using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Tickets;

namespace ResolveX.Application.Interfaces;

public interface ITicketService
{
    // Phase 7
    Task<TicketDetailDto> CreateAsync(CreateTicketDto request);
    Task<PagedResponse<TicketListItemDto>> GetMyTicketsAsync(TicketListQueryDto query);
    Task<PagedResponse<TicketListItemDto>> GetAuthorizedTicketsAsync(TicketListQueryDto query);
    Task<TicketDetailDto> GetByIdAsync(int id);

    // Phase 8
    Task<IReadOnlyList<StaffMemberDto>> GetAssignableStaffAsync(int id);
    Task<TicketDetailDto> AssignAsync(int id, AssignTicketDto request);
    Task<TicketDetailDto> AcceptAsync(int id);
    Task<TicketDetailDto> UpdateStatusAsync(int id, UpdateTicketStatusDto request);
    Task<TicketDetailDto> CloseAsync(int id);
    Task<TicketDetailDto> ReopenAsync(int id, ReopenTicketDto request);
    Task<IReadOnlyList<TicketHistoryDto>> GetHistoryAsync(int id);

    Task<TicketActionsDto> GetActionsAsync(int id);
}