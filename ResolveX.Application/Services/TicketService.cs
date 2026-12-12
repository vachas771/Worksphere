using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Application.Services;

public partial class TicketService : ITicketService
{
    private static readonly HashSet<string> AllowedSortFields = new(StringComparer.OrdinalIgnoreCase)
    {
        "createdAt", "updatedAt", "dueDate", "priority", "ticketNumber", "title"
    };

    private readonly ITicketRepository _tickets;
    private readonly ICategoryRepository _categories;
    private readonly IUserRepository _users;
    private readonly ICurrentUserService _currentUser;
    private readonly ISlaPolicyService _sla;
    private readonly ITicketAccessService _access;
    private readonly IAssetRepository _assets;

    public TicketService(
        ITicketRepository tickets,
        ICategoryRepository categories,
        IUserRepository users,
        ICurrentUserService currentUser,
        ISlaPolicyService sla,
        ITicketAccessService access,
        IAssetRepository assets)
    {
        _tickets = tickets;
        _categories = categories;
        _users = users;
        _currentUser = currentUser;
        _sla = sla;
        _access = access;
        _assets = assets;
    }

    public async Task<TicketDetailDto> CreateAsync(CreateTicketDto request)
    {
        var userId = _currentUser.UserId;

        var category = await _categories.GetByIdAsync(request.CategoryId)
            ?? throw new BadRequestException("The selected category does not exist.");

        if (!category.IsActive || !category.Department.IsActive)
        {
            throw new BadRequestException("The selected category is not currently available.");
        }

        // An asset can only be linked by the person it is assigned to.
        int? assetId = null;
        if (request.AssetId.HasValue)
        {
            var asset = await _assets.GetByIdAsync(request.AssetId.Value)
                ?? throw new BadRequestException("The selected asset does not exist.");

            if (asset.AssignedToUserId != userId)
            {
                throw new BadRequestException("You can only report a problem with an asset that is assigned to you.");
            }

            if (asset.Status == AssetStatus.Retired)
            {
                throw new BadRequestException("The selected asset is retired.");
            }

            assetId = asset.Id;
        }

        var now = DateTime.UtcNow;

        // The ticket's priority decides its deadlines.
        var targets = await _sla.GetTargetsAsync(request.Priority, now);

        // Automatic routing: the category decides which department receives the ticket.
        var ticket = new Ticket
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            CategoryId = category.Id,
            DepartmentId = category.DepartmentId,
            AssetId = assetId,
            CreatedByUserId = userId,
            Priority = request.Priority,
            Status = TicketStatus.PendingAssignment,
            CreatedAt = now,
            ResponseDueDate = targets?.ResponseDueUtc,
            DueDate = targets?.ResolutionDueUtc
        };

        var history = new List<TicketHistory>
        {
            new()
            {
                ChangedByUserId = userId,
                Action = TicketHistoryAction.Created,
                NewValue = TicketStatus.Created.ToString(),
                Notes = "Ticket created."
            },
            new()
            {
                ChangedByUserId = userId,
                Action = TicketHistoryAction.StatusChanged,
                OldValue = TicketStatus.Created.ToString(),
                NewValue = TicketStatus.PendingAssignment.ToString(),
                Notes = $"Automatically routed to {category.Department.Name}."
            }
        };

        await _tickets.AddAsync(ticket, history);

        var created = await _tickets.GetByIdWithDetailsAsync(ticket.Id)
            ?? throw new NotFoundException("The ticket could not be loaded after creation.");

        return ToDetailDto(created);
    }

    public async Task<PagedResponse<TicketListItemDto>> GetMyTicketsAsync(TicketListQueryDto query)
    {
        var filter = BuildFilter(query);
        filter.RestrictToCreatorId = _currentUser.UserId;   // always only your own

        return await RunListQueryAsync(filter);
    }

    public async Task<PagedResponse<TicketListItemDto>> GetAuthorizedTicketsAsync(TicketListQueryDto query)
    {
        var filter = BuildFilter(query);
        await ApplyViewScopeAsync(filter);

        return await RunListQueryAsync(filter);
    }

    public async Task<TicketDetailDto> GetByIdAsync(int id)
    {
        var ticket = await _tickets.GetByIdWithDetailsAsync(id)
            ?? throw new NotFoundException($"Ticket with id {id} was not found.");

        if (!await CanViewAsync(ticket))
        {
            throw new ForbiddenException("You do not have permission to view this ticket.");
        }

        return ToDetailDto(ticket);
    }

    // ---------------------------------------------------------------- helpers

    private async Task<PagedResponse<TicketListItemDto>> RunListQueryAsync(TicketFilter filter)
    {
        var (items, totalCount) = await _tickets.GetPagedAsync(filter);

        return new PagedResponse<TicketListItemDto>
        {
            Items = items.Select(ToListItemDto).ToList(),
            Page = filter.Page,
            PageSize = filter.PageSize,
            TotalCount = totalCount
        };
    }

    private static TicketFilter BuildFilter(TicketListQueryDto query)
    {
        if (!AllowedSortFields.Contains(query.SortBy))
        {
            throw new BadRequestException(
                $"Cannot sort by '{query.SortBy}'. Allowed: {string.Join(", ", AllowedSortFields)}.");
        }

        return new TicketFilter
        {
            Status = query.Status,
            Priority = query.Priority,
            CategoryId = query.CategoryId,
            DepartmentId = query.DepartmentId,
            AssignedToUserId = query.AssignedToUserId,
            AssetId = query.AssetId,
            Search = query.Search,
            SlaBreached = query.SlaBreached,
            SortBy = query.SortBy,
            Descending = !string.Equals(query.SortDirection, "asc", StringComparison.OrdinalIgnoreCase),
            Page = query.Page,
            PageSize = query.PageSize
        };
    }

    /// <summary>Limits a list to what the caller is allowed to see, based on role.</summary>
    private async Task ApplyViewScopeAsync(TicketFilter filter)
    {
        if (_currentUser.IsInRole(Roles.SuperAdmin))
        {
            return;   // sees everything
        }

        if (_currentUser.IsInRole(Roles.ITSupport) || _currentUser.IsInRole(Roles.HRAdmin))
        {
            var departmentId = await _users.GetDepartmentIdAsync(_currentUser.UserId)
                ?? throw new ForbiddenException(
                    "Your account is not assigned to a department. Please contact an administrator.");

            filter.RestrictToDepartmentId = departmentId;
            return;
        }

        // Safe default for anyone else: only their own tickets.
        filter.RestrictToCreatorId = _currentUser.UserId;
    }

    private static TicketListItemDto ToListItemDto(Ticket t) => new()
    {
        Id = t.Id,
        TicketNumber = t.TicketNumber,
        Title = t.Title,
        CategoryName = t.Category.Name,
        DepartmentName = t.Department.Name,
        Priority = t.Priority,
        Status = t.Status,
        CreatedByName = t.CreatedBy.FullName,
        AssignedToName = t.AssignedTo?.FullName,
        AssetTag = t.Asset?.AssetTag,
        CreatedAt = t.CreatedAt,
        DueDate = t.DueDate,
        ResponseDueDate = t.ResponseDueDate,
        SlaBreached = t.ResponseBreachedAt != null || t.ResolutionBreachedAt != null
    };

    private static TicketDetailDto ToDetailDto(Ticket t) => new()
    {
        Id = t.Id,
        TicketNumber = t.TicketNumber,
        Title = t.Title,
        Description = t.Description,
        CategoryId = t.CategoryId,
        CategoryName = t.Category.Name,
        DepartmentId = t.DepartmentId,
        DepartmentName = t.Department.Name,
        Priority = t.Priority,
        Status = t.Status,
        CreatedByUserId = t.CreatedByUserId,
        CreatedByName = t.CreatedBy.FullName,
        AssignedToUserId = t.AssignedToUserId,
        AssignedToName = t.AssignedTo?.FullName,
        AssetId = t.AssetId,
        AssetTag = t.Asset?.AssetTag,
        AssetName = t.Asset?.Name,
        CreatedAt = t.CreatedAt,
        UpdatedAt = t.UpdatedAt,
        DueDate = t.DueDate,
        ResolvedAt = t.ResolvedAt,
        ResolutionNotes = t.ResolutionNotes,
        ResponseDueDate = t.ResponseDueDate,
        FirstRespondedAt = t.FirstRespondedAt,
        ResponseBreachedAt = t.ResponseBreachedAt,
        ResolutionBreachedAt = t.ResolutionBreachedAt
    };
}