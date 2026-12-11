using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly ApplicationDbContext _context;

    public DashboardRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<TicketTotals> GetTotalsAsync(DashboardScope scope, DateTime nowUtc)
    {
        var row = await ScopedTickets(scope)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                Total = g.Count(),
                Open = g.Count(t => t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed),
                Resolved = g.Count(t => t.Status == TicketStatus.Resolved || t.Status == TicketStatus.Closed),
                Unassigned = g.Count(t => t.AssignedToUserId == null
                    && t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed),
                Overdue = g.Count(t => t.DueDate != null && t.DueDate < nowUtc
                    && t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed),
                SlaBreached = g.Count(t => t.ResponseBreachedAt != null || t.ResolutionBreachedAt != null)
            })
            .FirstOrDefaultAsync();

        // No tickets at all: the grouped query returns no row.
        if (row is null)
        {
            return new TicketTotals();
        }

        return new TicketTotals
        {
            Total = row.Total,
            Open = row.Open,
            Resolved = row.Resolved,
            Unassigned = row.Unassigned,
            Overdue = row.Overdue,
            SlaBreached = row.SlaBreached
        };
    }

    public async Task<Dictionary<TicketStatus, int>> GetStatusCountsAsync(DashboardScope scope)
    {
        return await ScopedTickets(scope)
            .GroupBy(t => t.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count);
    }

    public async Task<Dictionary<TicketPriority, int>> GetOpenPriorityCountsAsync(DashboardScope scope)
    {
        return await ScopedTickets(scope)
            .Where(t => t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed)
            .GroupBy(t => t.Priority)
            .Select(g => new { Priority = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Priority, x => x.Count);
    }

    public async Task<List<ResolvedTicketTiming>> GetResolvedTimingsAsync(DashboardScope scope)
    {
        // Only two small columns per ticket are loaded; the averaging happens in the service.
        return await ScopedTickets(scope)
            .Where(t => t.ResolvedAt != null)
            .Select(t => new ResolvedTicketTiming
            {
                DepartmentId = t.DepartmentId,
                CreatedAt = t.CreatedAt,
                ResolvedAt = t.ResolvedAt!.Value
            })
            .ToListAsync();
    }

    public async Task<List<DepartmentTicketStats>> GetDepartmentStatsAsync(DashboardScope scope, DateTime nowUtc)
    {
        return await ScopedTickets(scope)
            .GroupBy(t => new { t.DepartmentId, t.Department.Name })
            .Select(g => new DepartmentTicketStats
            {
                DepartmentId = g.Key.DepartmentId,
                DepartmentName = g.Key.Name,
                Total = g.Count(),
                Open = g.Count(t => t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed),
                Resolved = g.Count(t => t.Status == TicketStatus.Resolved || t.Status == TicketStatus.Closed),
                Overdue = g.Count(t => t.DueDate != null && t.DueDate < nowUtc
                    && t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed),
                SlaBreached = g.Count(t => t.ResponseBreachedAt != null || t.ResolutionBreachedAt != null)
            })
            .ToListAsync();
    }

    public async Task<SlaStats> GetSlaStatsAsync(DashboardScope scope, DateTime nowUtc)
    {
        var row = await ScopedTickets(scope)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                // Outcome known: answered, or the deadline has already passed.
                ResponseTracked = g.Count(t => t.ResponseDueDate != null
                    && (t.FirstRespondedAt != null || t.ResponseDueDate < nowUtc)),
                ResponseMet = g.Count(t => t.ResponseDueDate != null
                    && t.FirstRespondedAt != null && t.FirstRespondedAt <= t.ResponseDueDate),

                // Outcome known: resolved, or still open and already past the deadline.
                ResolutionTracked = g.Count(t => t.DueDate != null
                    && (t.ResolvedAt != null || t.DueDate < nowUtc)),
                ResolutionMet = g.Count(t => t.DueDate != null
                    && t.ResolvedAt != null && t.ResolvedAt <= t.DueDate),

                UnansweredPastResponseDue = g.Count(t => t.ResponseDueDate != null
                    && t.FirstRespondedAt == null && t.ResponseDueDate < nowUtc
                    && t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed),
                OpenPastResolutionDue = g.Count(t => t.DueDate != null && t.DueDate < nowUtc
                    && t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed)
            })
            .FirstOrDefaultAsync();

        if (row is null)
        {
            return new SlaStats();
        }

        return new SlaStats
        {
            ResponseTracked = row.ResponseTracked,
            ResponseMet = row.ResponseMet,
            ResolutionTracked = row.ResolutionTracked,
            ResolutionMet = row.ResolutionMet,
            UnansweredPastResponseDue = row.UnansweredPastResponseDue,
            OpenPastResolutionDue = row.OpenPastResolutionDue
        };
    }

    public async Task<List<StaffWorkload>> GetWorkloadAsync(DashboardScope scope, DateTime nowUtc)
    {
        var rows = await ScopedTickets(scope, applyCreatedRange: false)
            .Where(t => t.AssignedToUserId != null
                && t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed)
            .GroupBy(t => new { t.AssignedToUserId, t.AssignedTo!.FullName })
            .Select(g => new
            {
                g.Key.AssignedToUserId,
                g.Key.FullName,
                Open = g.Count(),
                Overdue = g.Count(t => t.DueDate != null && t.DueDate < nowUtc)
            })
            .ToListAsync();

        return rows
            .Select(r => new StaffWorkload
            {
                UserId = r.AssignedToUserId!,
                FullName = r.FullName,
                OpenTickets = r.Open,
                OverdueTickets = r.Overdue
            })
            .ToList();
    }

    public async Task<List<DateTime>> GetCreatedTimestampsAsync(
        DashboardScope scope, DateTime fromUtc, DateTime toUtcExclusive)
    {
        return await ScopedTickets(scope, applyCreatedRange: false)
            .Where(t => t.CreatedAt >= fromUtc && t.CreatedAt < toUtcExclusive)
            .Select(t => t.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<DateTime>> GetResolvedTimestampsAsync(
        DashboardScope scope, DateTime fromUtc, DateTime toUtcExclusive)
    {
        return await ScopedTickets(scope, applyCreatedRange: false)
            .Where(t => t.ResolvedAt != null && t.ResolvedAt >= fromUtc && t.ResolvedAt < toUtcExclusive)
            .Select(t => t.ResolvedAt!.Value)
            .ToListAsync();
    }

    /// <summary>The base query every statistic starts from: read-only, limited to the caller's scope.</summary>
    private IQueryable<Ticket> ScopedTickets(DashboardScope scope, bool applyCreatedRange = true)
    {
        var query = _context.Tickets.AsNoTracking().AsQueryable();

        if (scope.RestrictToCreatorId is not null)
        {
            query = query.Where(t => t.CreatedByUserId == scope.RestrictToCreatorId);
        }

        if (scope.RestrictToDepartmentId.HasValue)
        {
            query = query.Where(t => t.DepartmentId == scope.RestrictToDepartmentId.Value);
        }

        if (applyCreatedRange)
        {
            if (scope.CreatedFromUtc.HasValue)
            {
                query = query.Where(t => t.CreatedAt >= scope.CreatedFromUtc.Value);
            }

            if (scope.CreatedToUtcExclusive.HasValue)
            {
                query = query.Where(t => t.CreatedAt < scope.CreatedToUtcExclusive.Value);
            }
        }

        return query;
    }
}