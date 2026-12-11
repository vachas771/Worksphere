using ResolveX.Application.DTOs.Dashboard;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Application.Services;

public class DashboardService : IDashboardService
{
    private const int MaxTrendDays = 366;

    private readonly IDashboardRepository _dashboard;
    private readonly IDepartmentRepository _departments;
    private readonly IUserRepository _users;
    private readonly ICurrentUserService _currentUser;

    public DashboardService(
        IDashboardRepository dashboard,
        IDepartmentRepository departments,
        IUserRepository users,
        ICurrentUserService currentUser)
    {
        _dashboard = dashboard;
        _departments = departments;
        _users = users;
        _currentUser = currentUser;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync(DashboardQueryDto query)
    {
        var scope = await BuildScopeAsync(query);
        var now = DateTime.UtcNow;

        var totals = await _dashboard.GetTotalsAsync(scope, now);
        var statusCounts = await _dashboard.GetStatusCountsAsync(scope);
        var priorityCounts = await _dashboard.GetOpenPriorityCountsAsync(scope);
        var timings = await _dashboard.GetResolvedTimingsAsync(scope);

        return new DashboardSummaryDto
        {
            TotalTickets = totals.Total,
            OpenTickets = totals.Open,
            ResolvedTickets = totals.Resolved,
            UnassignedTickets = totals.Unassigned,
            OverdueTickets = totals.Overdue,
            SlaBreachedTickets = totals.SlaBreached,
            AverageResolutionHours = AverageHours(timings),

            // Every status and priority is listed, even with a count of 0 (charts need that).
            ByStatus = Enum.GetValues<TicketStatus>()
                .Select(s => new CountItemDto { Name = s.ToString(), Count = statusCounts.GetValueOrDefault(s) })
                .ToList(),

            OpenByPriority = new[]
                {
                    TicketPriority.Critical, TicketPriority.High, TicketPriority.Medium, TicketPriority.Low
                }
                .Select(p => new CountItemDto { Name = p.ToString(), Count = priorityCounts.GetValueOrDefault(p) })
                .ToList()
        };
    }

    public async Task<IReadOnlyList<DepartmentStatsDto>> GetDepartmentStatsAsync(DashboardQueryDto query)
    {
        var scope = await BuildScopeAsync(query);
        var now = DateTime.UtcNow;

        var stats = await _dashboard.GetDepartmentStatsAsync(scope, now);
        var timings = await _dashboard.GetResolvedTimingsAsync(scope);

        var averageByDepartment = timings
            .GroupBy(t => t.DepartmentId)
            .ToDictionary(g => g.Key, g => AverageHours(g));

        var result = stats
            .Select(s => new DepartmentStatsDto
            {
                DepartmentId = s.DepartmentId,
                DepartmentName = s.DepartmentName,
                TotalTickets = s.Total,
                OpenTickets = s.Open,
                ResolvedTickets = s.Resolved,
                OverdueTickets = s.Overdue,
                SlaBreachedTickets = s.SlaBreached,
                AverageResolutionHours = averageByDepartment.GetValueOrDefault(s.DepartmentId)
            })
            .ToList();

        // A support department with no tickets still deserves a row of zeros.
        var supportDepartments = (await _departments.GetAllAsync(includeInactive: false))
            .Where(d => d.IsSupportDepartment);

        if (scope.RestrictToDepartmentId is { } onlyDepartmentId)
        {
            supportDepartments = supportDepartments.Where(d => d.Id == onlyDepartmentId);
        }

        foreach (var department in supportDepartments.Where(d => result.All(r => r.DepartmentId != d.Id)))
        {
            result.Add(new DepartmentStatsDto
            {
                DepartmentId = department.Id,
                DepartmentName = department.Name
            });
        }

        return result
            .OrderByDescending(r => r.TotalTickets)
            .ThenBy(r => r.DepartmentName)
            .ToList();
    }

    public async Task<IReadOnlyList<TrendPointDto>> GetTrendAsync(DashboardQueryDto query)
    {
        // The trend has its own date window: it defaults to the last 30 days.
        var toDay = (query.To ?? DateTime.UtcNow).Date;
        var fromDay = (query.From ?? toDay.AddDays(-29)).Date;

        if (fromDay > toDay)
        {
            throw new BadRequestException("'from' must not be after 'to'.");
        }

        if ((toDay - fromDay).TotalDays >= MaxTrendDays)
        {
            throw new BadRequestException($"The trend can cover at most {MaxTrendDays} days.");
        }

        var scope = await BuildScopeAsync(query);

        var fromUtc = DateTime.SpecifyKind(fromDay, DateTimeKind.Utc);
        var toUtcExclusive = DateTime.SpecifyKind(toDay.AddDays(1), DateTimeKind.Utc);

        var created = await _dashboard.GetCreatedTimestampsAsync(scope, fromUtc, toUtcExclusive);
        var resolved = await _dashboard.GetResolvedTimestampsAsync(scope, fromUtc, toUtcExclusive);

        var createdPerDay = created.GroupBy(DateOnly.FromDateTime).ToDictionary(g => g.Key, g => g.Count());
        var resolvedPerDay = resolved.GroupBy(DateOnly.FromDateTime).ToDictionary(g => g.Key, g => g.Count());

        // One point per day, including days with nothing happening.
        var points = new List<TrendPointDto>();
        for (var day = fromDay; day <= toDay; day = day.AddDays(1))
        {
            var key = DateOnly.FromDateTime(day);
            points.Add(new TrendPointDto
            {
                Date = key,
                Created = createdPerDay.GetValueOrDefault(key),
                Resolved = resolvedPerDay.GetValueOrDefault(key)
            });
        }

        return points;
    }

    public async Task<SlaComplianceDto> GetSlaComplianceAsync(DashboardQueryDto query)
    {
        var scope = await BuildScopeAsync(query);
        var stats = await _dashboard.GetSlaStatsAsync(scope, DateTime.UtcNow);

        return new SlaComplianceDto
        {
            ResponseTracked = stats.ResponseTracked,
            ResponseMet = stats.ResponseMet,
            ResponseCompliancePercent = Percent(stats.ResponseMet, stats.ResponseTracked),
            ResolutionTracked = stats.ResolutionTracked,
            ResolutionMet = stats.ResolutionMet,
            ResolutionCompliancePercent = Percent(stats.ResolutionMet, stats.ResolutionTracked),
            UnansweredPastResponseDue = stats.UnansweredPastResponseDue,
            OpenPastResolutionDue = stats.OpenPastResolutionDue
        };
    }

    public async Task<IReadOnlyList<StaffWorkloadDto>> GetWorkloadAsync(DashboardQueryDto query)
    {
        var scope = await BuildScopeAsync(query);
        var workload = await _dashboard.GetWorkloadAsync(scope, DateTime.UtcNow);

        return workload
            .OrderByDescending(w => w.OpenTickets)
            .ThenBy(w => w.FullName)
            .Select(w => new StaffWorkloadDto
            {
                UserId = w.UserId,
                FullName = w.FullName,
                OpenTickets = w.OpenTickets,
                OverdueTickets = w.OverdueTickets
            })
            .ToList();
    }

    // ---------------------------------------------------------------- helpers

    /// <summary>Turns the caller's role and the query into the set of tickets the numbers may cover.</summary>
    private async Task<DashboardScope> BuildScopeAsync(DashboardQueryDto query)
    {
        var scope = new DashboardScope();

        if (query.From.HasValue)
        {
            scope.CreatedFromUtc = DateTime.SpecifyKind(query.From.Value.Date, DateTimeKind.Utc);
        }

        if (query.To.HasValue)
        {
            // "to" is inclusive, so the exclusive limit is the start of the next day.
            scope.CreatedToUtcExclusive = DateTime.SpecifyKind(query.To.Value.Date, DateTimeKind.Utc).AddDays(1);
        }

        if (scope.CreatedFromUtc.HasValue && scope.CreatedToUtcExclusive.HasValue
            && scope.CreatedFromUtc >= scope.CreatedToUtcExclusive)
        {
            throw new BadRequestException("'from' must not be after 'to'.");
        }

        if (_currentUser.IsInRole(Roles.SuperAdmin))
        {
            scope.RestrictToDepartmentId = query.DepartmentId;   // optional narrowing
            return scope;
        }

        if (_currentUser.IsInRole(Roles.ITSupport) || _currentUser.IsInRole(Roles.HRAdmin))
        {
            var departmentId = await _users.GetDepartmentIdAsync(_currentUser.UserId)
                ?? throw new ForbiddenException(
                    "Your account is not assigned to a department. Please contact an administrator.");

            if (query.DepartmentId.HasValue && query.DepartmentId.Value != departmentId)
            {
                throw new ForbiddenException("You can only view statistics of your own department.");
            }

            scope.RestrictToDepartmentId = departmentId;
            return scope;
        }

        // Everyone else sees statistics of their own tickets only.
        scope.RestrictToCreatorId = _currentUser.UserId;
        scope.RestrictToDepartmentId = query.DepartmentId;
        return scope;
    }

    private static double? AverageHours(IEnumerable<ResolvedTicketTiming> timings)
    {
        var list = timings.ToList();

        return list.Count == 0
            ? null
            : Math.Round(list.Average(t => (t.ResolvedAt - t.CreatedAt).TotalHours), 2);
    }

    private static double? Percent(int met, int tracked) =>
        tracked == 0 ? null : Math.Round(met * 100.0 / tracked, 1);
}