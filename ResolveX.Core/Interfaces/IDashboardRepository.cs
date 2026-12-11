using ResolveX.Core.Enums;
using ResolveX.Core.Models;

namespace ResolveX.Core.Interfaces;

public interface IDashboardRepository
{
    Task<TicketTotals> GetTotalsAsync(DashboardScope scope, DateTime nowUtc);
    Task<Dictionary<TicketStatus, int>> GetStatusCountsAsync(DashboardScope scope);
    Task<Dictionary<TicketPriority, int>> GetOpenPriorityCountsAsync(DashboardScope scope);
    Task<List<ResolvedTicketTiming>> GetResolvedTimingsAsync(DashboardScope scope);
    Task<List<DepartmentTicketStats>> GetDepartmentStatsAsync(DashboardScope scope, DateTime nowUtc);
    Task<SlaStats> GetSlaStatsAsync(DashboardScope scope, DateTime nowUtc);

    /// <summary>Open tickets per assignee. Current state, so the creation-date range is ignored.</summary>
    Task<List<StaffWorkload>> GetWorkloadAsync(DashboardScope scope, DateTime nowUtc);

    /// <summary>Creation times in a range. Uses the given range, not the scope's date range.</summary>
    Task<List<DateTime>> GetCreatedTimestampsAsync(DashboardScope scope, DateTime fromUtc, DateTime toUtcExclusive);

    /// <summary>Resolution times in a range. Uses the given range, not the scope's date range.</summary>
    Task<List<DateTime>> GetResolvedTimestampsAsync(DashboardScope scope, DateTime fromUtc, DateTime toUtcExclusive);
}