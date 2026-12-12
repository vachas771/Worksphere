using NSubstitute;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;

namespace ResolveX.Tests.Services;

public class TicketAccessServiceTests
{
    private readonly ITicketRepository _tickets = Substitute.For<ITicketRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();
    private readonly TicketAccessService _service;

    public TicketAccessServiceTests()
    {
        _service = new TicketAccessService(_tickets, _users, _currentUser);
    }

    private void LoginAs(string userId, params string[] roles)
    {
        _currentUser.UserId.Returns(userId);
        foreach (var role in roles)
        {
            _currentUser.IsInRole(role).Returns(true);
        }
    }

    [Fact]
    public async Task The_requester_can_view_but_not_manage_their_own_ticket()
    {
        LoginAs("employee-1", Roles.Employee);
        var ticket = TestData.CreateTicket(createdBy: "employee-1");

        Assert.True(await _service.CanViewAsync(ticket));
        Assert.False(await _service.CanManageAsync(ticket));
    }

    [Fact]
    public async Task Another_employee_cannot_view_the_ticket()
    {
        LoginAs("employee-2", Roles.Employee);
        var ticket = TestData.CreateTicket(createdBy: "employee-1");

        Assert.False(await _service.CanViewAsync(ticket));
    }

    [Fact]
    public async Task The_assignee_can_manage_the_ticket()
    {
        LoginAs("staff-1");
        var ticket = TestData.CreateTicket(assignedTo: "staff-1");

        Assert.True(await _service.CanManageAsync(ticket));
    }

    [Fact]
    public async Task Support_staff_of_the_same_department_can_manage()
    {
        LoginAs("staff-2", Roles.ITSupport);
        _users.GetDepartmentIdAsync("staff-2").Returns((int?)1);
        var ticket = TestData.CreateTicket(departmentId: 1);

        Assert.True(await _service.CanManageAsync(ticket));
    }

    [Fact]
    public async Task Support_staff_of_another_department_cannot_manage_or_view()
    {
        LoginAs("staff-3", Roles.ITSupport);
        _users.GetDepartmentIdAsync("staff-3").Returns((int?)2);
        var ticket = TestData.CreateTicket(departmentId: 1);

        Assert.False(await _service.CanManageAsync(ticket));
        Assert.False(await _service.CanViewAsync(ticket));
    }

    [Fact]
    public async Task Support_staff_without_a_department_cannot_manage()
    {
        LoginAs("staff-4", Roles.HRAdmin);
        _users.GetDepartmentIdAsync("staff-4").Returns((int?)null);

        Assert.False(await _service.CanManageAsync(TestData.CreateTicket()));
    }

    [Fact]
    public async Task A_super_admin_can_manage_any_ticket()
    {
        LoginAs("admin-1", Roles.SuperAdmin);

        Assert.True(await _service.CanManageAsync(TestData.CreateTicket(departmentId: 99)));
    }

    [Fact]
    public async Task Loading_a_missing_ticket_throws_NotFound()
    {
        LoginAs("employee-1");
        _tickets.GetByIdWithDetailsAsync(99).Returns((Ticket?)null);

        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetTicketForViewAsync(99));
    }

    [Fact]
    public async Task Loading_someone_elses_ticket_throws_Forbidden()
    {
        LoginAs("employee-2");
        _tickets.GetByIdWithDetailsAsync(1).Returns(TestData.CreateTicket(createdBy: "employee-1"));

        await Assert.ThrowsAsync<ForbiddenException>(() => _service.GetTicketForViewAsync(1));
    }
}