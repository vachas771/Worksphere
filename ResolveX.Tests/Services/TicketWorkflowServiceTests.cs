using NSubstitute;
using ResolveX.Application.DTOs.Sla;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Tests.Services;

public class TicketWorkflowServiceTests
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

    private Ticket Arrange(Ticket ticket, string userId, bool canManage)
    {
        _currentUser.UserId.Returns(userId);
        _access.CanManageAsync(Arg.Any<Ticket>()).Returns(canManage);
        _tickets.GetByIdForUpdateAsync(ticket.Id).Returns(ticket);
        _tickets.GetByIdWithDetailsAsync(ticket.Id).Returns(ticket);
        return ticket;
    }

    // ------------------------------------------------------------ status changes

    [Fact]
    public async Task Resolving_without_resolution_notes_is_rejected()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.InProgress, assignedTo: "staff-1"), "staff-1", true);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().UpdateStatusAsync(ticket.Id, new UpdateTicketStatusDto { Status = TicketStatus.Resolved }));
    }

    [Fact]
    public async Task Putting_a_ticket_on_hold_needs_a_reason()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.InProgress, assignedTo: "staff-1"), "staff-1", true);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().UpdateStatusAsync(ticket.Id, new UpdateTicketStatusDto { Status = TicketStatus.OnHold }));
    }

    [Fact]
    public async Task An_invalid_transition_is_a_conflict()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Resolved, assignedTo: "staff-1"), "staff-1", true);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().UpdateStatusAsync(ticket.Id, new UpdateTicketStatusDto { Status = TicketStatus.InProgress }));
    }

    [Fact]
    public async Task Someone_who_cannot_manage_the_ticket_is_forbidden()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Assigned, assignedTo: "staff-1"), "employee-9", false);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().UpdateStatusAsync(ticket.Id, new UpdateTicketStatusDto { Status = TicketStatus.InProgress }));
    }

    [Fact]
    public async Task The_endpoint_refuses_statuses_that_have_their_own_endpoint()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Resolved, assignedTo: "staff-1"), "staff-1", true);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().UpdateStatusAsync(ticket.Id, new UpdateTicketStatusDto { Status = TicketStatus.Closed }));
    }

    [Fact]
    public async Task Resolving_sets_the_resolution_time_and_notes_and_writes_history()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.InProgress, assignedTo: "staff-1"), "staff-1", true);

        await CreateService().UpdateStatusAsync(ticket.Id, new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved,
            ResolutionNotes = "  Reinstalled the VPN client.  "
        });

        Assert.Equal(TicketStatus.Resolved, ticket.Status);
        Assert.NotNull(ticket.ResolvedAt);
        Assert.Equal("Reinstalled the VPN client.", ticket.ResolutionNotes);

        await _tickets.Received(1).UpdateAsync(
            ticket,
            Arg.Is<IEnumerable<TicketHistory>>(h => h.Count() == 1 && h.First().Action == TicketHistoryAction.StatusChanged));
    }

    // ------------------------------------------------------------ assignment

    [Fact]
    public async Task Assigning_to_someone_from_another_department_is_rejected()
    {
        var ticket = Arrange(TestData.CreateTicket(departmentId: 1), "staff-1", true);
        _users.GetSummaryAsync("staff-9").Returns(new UserSummary
        {
            Id = "staff-9", FullName = "Other Dept", DepartmentId = 2, IsActive = true,
            Roles = { Roles.ITSupport }
        });

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().AssignAsync(ticket.Id, new AssignTicketDto { AssigneeUserId = "staff-9" }));
    }

    [Fact]
    public async Task Assigning_to_an_employee_without_a_support_role_is_rejected()
    {
        var ticket = Arrange(TestData.CreateTicket(departmentId: 1), "staff-1", true);
        _users.GetSummaryAsync("emp-5").Returns(new UserSummary
        {
            Id = "emp-5", FullName = "Plain Employee", DepartmentId = 1, IsActive = true,
            Roles = { Roles.Employee }
        });

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().AssignAsync(ticket.Id, new AssignTicketDto { AssigneeUserId = "emp-5" }));
    }

    [Fact]
    public async Task Assigning_to_an_inactive_user_is_rejected()
    {
        var ticket = Arrange(TestData.CreateTicket(departmentId: 1), "staff-1", true);
        _users.GetSummaryAsync("staff-7").Returns(new UserSummary
        {
            Id = "staff-7", FullName = "Gone", DepartmentId = 1, IsActive = false,
            Roles = { Roles.ITSupport }
        });

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().AssignAsync(ticket.Id, new AssignTicketDto { AssigneeUserId = "staff-7" }));
    }

    [Fact]
    public async Task The_first_assignment_moves_the_ticket_to_Assigned_and_records_the_first_response()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.PendingAssignment, departmentId: 1), "staff-1", true);
        _users.GetSummaryAsync("staff-2").Returns(new UserSummary
        {
            Id = "staff-2", FullName = "Staff Two", DepartmentId = 1, IsActive = true,
            Roles = { Roles.ITSupport }
        });

        await CreateService().AssignAsync(ticket.Id, new AssignTicketDto { AssigneeUserId = "staff-2" });

        Assert.Equal(TicketStatus.Assigned, ticket.Status);
        Assert.Equal("staff-2", ticket.AssignedToUserId);
        Assert.NotNull(ticket.FirstRespondedAt);

        // One history row for the assignment, one for the status change.
        await _tickets.Received(1).UpdateAsync(ticket, Arg.Is<IEnumerable<TicketHistory>>(h => h.Count() == 2));
    }

    [Fact]
    public async Task Assigning_to_the_current_assignee_is_a_conflict()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Assigned, assignedTo: "staff-2", departmentId: 1), "staff-1", true);
        _users.GetSummaryAsync("staff-2").Returns(new UserSummary
        {
            Id = "staff-2", FullName = "Staff Two", DepartmentId = 1, IsActive = true,
            Roles = { Roles.ITSupport }
        });

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().AssignAsync(ticket.Id, new AssignTicketDto { AssigneeUserId = "staff-2" }));
    }

    // ------------------------------------------------------------ close and reopen

    [Fact]
    public async Task A_different_employee_cannot_close_the_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1"), "employee-2", false);

        await Assert.ThrowsAsync<ForbiddenException>(() => CreateService().CloseAsync(ticket.Id));
    }

    [Fact]
    public async Task The_requester_can_close_a_resolved_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1"), "employee-1", false);

        await CreateService().CloseAsync(ticket.Id);

        Assert.Equal(TicketStatus.Closed, ticket.Status);
    }

    [Fact]
    public async Task An_open_ticket_cannot_be_closed()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.InProgress, createdBy: "employee-1"), "employee-1", false);

        await Assert.ThrowsAsync<ConflictException>(() => CreateService().CloseAsync(ticket.Id));
    }

    [Fact]
    public async Task The_requester_can_reopen_a_recently_resolved_ticket_and_gets_a_new_deadline()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1");
        ticket.ResolvedAt = DateTime.UtcNow.AddDays(-2);
        Arrange(ticket, "employee-1", false);

        var newDeadline = DateTime.UtcNow.AddHours(8);
        _sla.GetTargetsAsync(TicketPriority.High, Arg.Any<DateTime>())
            .Returns(new SlaTargets { ResponseDueUtc = DateTime.UtcNow.AddHours(1), ResolutionDueUtc = newDeadline });

        await CreateService().ReopenAsync(ticket.Id, new ReopenTicketDto { Reason = "The problem is back" });

        Assert.Equal(TicketStatus.Reopened, ticket.Status);
        Assert.Null(ticket.ResolvedAt);
        Assert.Equal(newDeadline, ticket.DueDate);
        Assert.Null(ticket.ResolutionBreachedAt);
    }

    [Fact]
    public async Task The_requester_cannot_reopen_after_the_reopen_window()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1");
        ticket.ResolvedAt = DateTime.UtcNow.AddDays(-8);
        Arrange(ticket, "employee-1", false);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().ReopenAsync(ticket.Id, new ReopenTicketDto { Reason = "Too late maybe" }));
    }

    [Fact]
    public async Task The_requester_cannot_reopen_a_closed_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1"), "employee-1", false);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().ReopenAsync(ticket.Id, new ReopenTicketDto { Reason = "Please reopen" }));
    }

    [Fact]
    public async Task Support_staff_can_reopen_a_closed_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1"), "staff-1", true);

        await CreateService().ReopenAsync(ticket.Id, new ReopenTicketDto { Reason = "Customer called back" });

        Assert.Equal(TicketStatus.Reopened, ticket.Status);
    }
}