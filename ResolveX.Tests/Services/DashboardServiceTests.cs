using NSubstitute;
using ResolveX.Application.DTOs.Dashboard;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Constants;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Tests.Services;

public class DashboardServiceTests
{
    private readonly IDashboardRepository _dashboard = Substitute.For<IDashboardRepository>();
    private readonly IDepartmentRepository _departments = Substitute.For<IDepartmentRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();
    private DashboardScope? _scope;

    public DashboardServiceTests()
    {
        // Capture the scope the service builds, and return empty statistics.
        _dashboard
            .GetTotalsAsync(Arg.Do<DashboardScope>(s => _scope = s), Arg.Any<DateTime>())
            .Returns(new TicketTotals());
        _dashboard.GetStatusCountsAsync(Arg.Any<DashboardScope>()).Returns(new Dictionary<TicketStatus, int>());
        _dashboard.GetOpenPriorityCountsAsync(Arg.Any<DashboardScope>()).Returns(new Dictionary<TicketPriority, int>());
        _dashboard.GetResolvedTimingsAsync(Arg.Any<DashboardScope>()).Returns(new List<ResolvedTicketTiming>());
    }

    private DashboardService CreateService() => new(_dashboard, _departments, _users, _currentUser);

    [Fact]
    public async Task An_employee_only_sees_their_own_tickets()
    {
        _currentUser.UserId.Returns("employee-1");

        await CreateService().GetSummaryAsync(new DashboardQueryDto());

        Assert.Equal("employee-1", _scope!.RestrictToCreatorId);
        Assert.Null(_scope.RestrictToDepartmentId);
    }

    [Fact]
    public async Task Support_staff_are_limited_to_their_own_department()
    {
        _currentUser.UserId.Returns("staff-1");
        _currentUser.IsInRole(Roles.ITSupport).Returns(true);
        _users.GetDepartmentIdAsync("staff-1").Returns((int?)3);

        await CreateService().GetSummaryAsync(new DashboardQueryDto());

        Assert.Equal(3, _scope!.RestrictToDepartmentId);
        Assert.Null(_scope.RestrictToCreatorId);
    }

    [Fact]
    public async Task Support_staff_cannot_ask_for_another_department()
    {
        _currentUser.UserId.Returns("staff-1");
        _currentUser.IsInRole(Roles.ITSupport).Returns(true);
        _users.GetDepartmentIdAsync("staff-1").Returns((int?)3);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().GetSummaryAsync(new DashboardQueryDto { DepartmentId = 5 }));
    }

    [Fact]
    public async Task Support_staff_without_a_department_are_forbidden()
    {
        _currentUser.UserId.Returns("staff-1");
        _currentUser.IsInRole(Roles.HRAdmin).Returns(true);
        _users.GetDepartmentIdAsync("staff-1").Returns((int?)null);

        await Assert.ThrowsAsync<ForbiddenException>(() => CreateService().GetSummaryAsync(new DashboardQueryDto()));
    }

    [Fact]
    public async Task A_super_admin_sees_everything_and_may_narrow_by_department()
    {
        _currentUser.UserId.Returns("admin-1");
        _currentUser.IsInRole(Roles.SuperAdmin).Returns(true);

        await CreateService().GetSummaryAsync(new DashboardQueryDto { DepartmentId = 2 });

        Assert.Equal(2, _scope!.RestrictToDepartmentId);
        Assert.Null(_scope.RestrictToCreatorId);
    }

    [Fact]
    public async Task The_end_date_is_inclusive()
    {
        _currentUser.UserId.Returns("admin-1");
        _currentUser.IsInRole(Roles.SuperAdmin).Returns(true);

        await CreateService().GetSummaryAsync(new DashboardQueryDto
        {
            From = new DateTime(2026, 12, 1),
            To = new DateTime(2026, 12, 31)
        });

        Assert.Equal(new DateTime(2026, 12, 1), _scope!.CreatedFromUtc);
        Assert.Equal(new DateTime(2027, 1, 1), _scope.CreatedToUtcExclusive);   // start of the next day
    }

    [Fact]
    public async Task A_start_date_after_the_end_date_is_rejected()
    {
        _currentUser.UserId.Returns("admin-1");
        _currentUser.IsInRole(Roles.SuperAdmin).Returns(true);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().GetSummaryAsync(new DashboardQueryDto
            {
                From = new DateTime(2026, 12, 31),
                To = new DateTime(2026, 12, 1)
            }));
    }

    [Fact]
    public async Task The_summary_lists_every_status_even_when_the_count_is_zero()
    {
        _currentUser.UserId.Returns("employee-1");

        var summary = await CreateService().GetSummaryAsync(new DashboardQueryDto());

        Assert.Equal(Enum.GetValues<TicketStatus>().Length, summary.ByStatus.Count);
        Assert.All(summary.ByStatus, item => Assert.Equal(0, item.Count));
        Assert.Null(summary.AverageResolutionHours);   // nothing resolved yet: no misleading 0
    }

    [Fact]
    public async Task The_trend_has_one_point_per_day_including_empty_days()
    {
        _currentUser.UserId.Returns("employee-1");
        _dashboard.GetCreatedTimestampsAsync(Arg.Any<DashboardScope>(), Arg.Any<DateTime>(), Arg.Any<DateTime>())
            .Returns(new List<DateTime> { new(2026, 12, 3, 10, 0, 0), new(2026, 12, 3, 15, 0, 0) });
        _dashboard.GetResolvedTimestampsAsync(Arg.Any<DashboardScope>(), Arg.Any<DateTime>(), Arg.Any<DateTime>())
            .Returns(new List<DateTime> { new(2026, 12, 4, 9, 0, 0) });

        var points = await CreateService().GetTrendAsync(new DashboardQueryDto
        {
            From = new DateTime(2026, 12, 1),
            To = new DateTime(2026, 12, 5)
        });

        Assert.Equal(5, points.Count);
        Assert.Equal(2, points.Single(p => p.Date == new DateOnly(2026, 12, 3)).Created);
        Assert.Equal(1, points.Single(p => p.Date == new DateOnly(2026, 12, 4)).Resolved);
        Assert.Equal(0, points.Single(p => p.Date == new DateOnly(2026, 12, 1)).Created);
    }

    [Fact]
    public async Task A_trend_longer_than_366_days_is_rejected()
    {
        _currentUser.UserId.Returns("employee-1");

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().GetTrendAsync(new DashboardQueryDto
            {
                From = new DateTime(2025, 1, 1),
                To = new DateTime(2026, 12, 31)
            }));
    }
}