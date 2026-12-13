using NSubstitute;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Tests.Services;

public class TicketActionsTests
{
    private readonly ITicketRepository _tickets = Substitute.For<ITicketRepository>();
    private readonly ICategoryRepository _categories = Substitute.For<ICategoryRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();
    private readonly ISlaPolicyService _sla = Substitute.For<ISlaPolicyService>();
    private readonly ITicketAccessService _access = Substitute.For<ITicketAccessService>();
    private readonly IAssetRepository _assets = Substitute.For<IAssetRepository>();

    private TicketService CreateService() =>
        new(_tickets, _categories, _users, _currentUser, _sla, _access, _assets);

    private Ticket Arrange(Ticket ticket, string userId, bool canManage, params string[] roles)
    {
        _currentUser.UserId.Returns(userId);
        foreach (var role in roles)
        {
            _currentUser.IsInRole(role).Returns(true);
        }

        _tickets.GetByIdWithDetailsAsync(ticket.Id).Returns(ticket);
        _access.CanViewAsync(Arg.Any<Ticket>()).Returns(true);
        _access.CanManageAsync(Arg.Any<Ticket>()).Returns(canManage);
        return ticket;
    }

    [Fact]
    public async Task A_requester_of_a_recently_resolved_ticket_can_close_reopen_and_rate_it()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1");
        ticket.ResolvedAt = DateTime.UtcNow.AddDays(-1);
        Arrange(ticket, "employee-1", canManage: false);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.True(actions.CanClose);
        Assert.True(actions.CanReopen);
        Assert.True(actions.CanRate);
        Assert.True(actions.CanComment);
        Assert.False(actions.CanAssign);
        Assert.False(actions.CanAddInternalNote);
        Assert.Empty(actions.AllowedStatusChanges);
    }

    [Fact]
    public async Task A_requester_cannot_reopen_after_the_reopen_window()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1");
        ticket.ResolvedAt = DateTime.UtcNow.AddDays(-8);
        Arrange(ticket, "employee-1", canManage: false);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.True(actions.CanClose);
        Assert.False(actions.CanReopen);
    }

    [Fact]
    public async Task A_rated_ticket_cannot_be_rated_again()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1");
        Arrange(ticket, "employee-1", canManage: false);
        _tickets.HasFeedbackAsync(ticket.Id).Returns(true);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.False(actions.CanRate);
    }

    [Fact]
    public async Task Support_staff_can_assign_and_accept_an_unassigned_ticket()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.PendingAssignment, createdBy: "employee-1");
        Arrange(ticket, "staff-1", canManage: true, Roles.ITSupport);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.True(actions.CanAssign);
        Assert.True(actions.CanAccept);
        Assert.True(actions.CanAddInternalNote);
        Assert.Empty(actions.AllowedStatusChanges);   // nobody is assigned yet
        Assert.False(actions.CanClose);
    }

    [Fact]
    public async Task A_super_admin_can_assign_but_not_accept_because_they_are_not_support_staff()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.PendingAssignment, createdBy: "employee-1");
        Arrange(ticket, "admin-1", canManage: true, Roles.SuperAdmin);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.True(actions.CanAssign);
        Assert.False(actions.CanAccept);
    }

    [Fact]
    public async Task The_allowed_status_changes_follow_the_workflow()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.InProgress, assignedTo: "staff-1");
        Arrange(ticket, "staff-1", canManage: true, Roles.ITSupport);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.Equal(new[] { TicketStatus.OnHold, TicketStatus.Resolved }, actions.AllowedStatusChanges);
    }

    [Fact]
    public async Task For_an_assigned_ticket_only_the_statuses_the_endpoint_accepts_are_offered()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Assigned, assignedTo: "staff-1");
        Arrange(ticket, "staff-1", canManage: true, Roles.ITSupport);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        // The workflow also allows Assigned -> PendingAssignment, but that is not a status-endpoint action.
        Assert.Equal(new[] { TicketStatus.InProgress, TicketStatus.OnHold }, actions.AllowedStatusChanges);
    }

    [Fact]
    public async Task A_closed_ticket_is_read_only_but_staff_can_reopen_it()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1");
        Arrange(ticket, "staff-1", canManage: true, Roles.ITSupport);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.False(actions.CanComment);
        Assert.False(actions.CanAddAttachment);
        Assert.False(actions.CanAddInternalNote);
        Assert.False(actions.CanAssign);
        Assert.True(actions.CanReopen);
    }

    [Fact]
    public async Task A_requester_cannot_reopen_a_closed_ticket()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1");
        Arrange(ticket, "employee-1", canManage: false);

        var actions = await CreateService().GetActionsAsync(ticket.Id);

        Assert.False(actions.CanReopen);
    }

    [Fact]
    public async Task Someone_who_cannot_view_the_ticket_is_forbidden()
    {
        var ticket = Arrange(TestData.CreateTicket(), "employee-9", canManage: false);
        _access.CanViewAsync(Arg.Any<Ticket>()).Returns(false);

        await Assert.ThrowsAsync<ForbiddenException>(() => CreateService().GetActionsAsync(ticket.Id));
    }
}