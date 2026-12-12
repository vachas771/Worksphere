using NSubstitute;
using ResolveX.Application.Services;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Tests.Services;

public class SlaEscalationServiceTests
{
    private readonly ITicketRepository _tickets = Substitute.For<ITicketRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private List<Notification>? _saved;

    public SlaEscalationServiceTests()
    {
        // Remember the notifications the service asks to save.
        _tickets
            .When(t => t.SaveEscalationAsync(Arg.Any<IEnumerable<Notification>>()))
            .Do(call => _saved = call.Arg<IEnumerable<Notification>>().ToList());

        _users.GetActiveUserIdsInRoleAsync(Roles.SuperAdmin).Returns(new List<string> { "admin-1" });

        _users.GetActiveStaffByDepartmentAsync(1).Returns(new List<UserSummary>
        {
            new() { Id = "staff-1", FullName = "Staff One", DepartmentId = 1, IsActive = true },
            new() { Id = "staff-2", FullName = "Staff Two", DepartmentId = 1, IsActive = true }
        });
    }

    private SlaEscalationService CreateService() => new(_tickets, _users);

    private void ReturnCandidates(params Ticket[] tickets) =>
        _tickets.GetEscalationCandidatesAsync(Arg.Any<DateTime>()).Returns(tickets.ToList());

    [Fact]
    public async Task An_unanswered_ticket_past_its_response_deadline_alerts_the_whole_department()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.PendingAssignment);
        ticket.ResponseDueDate = DateTime.UtcNow.AddMinutes(-10);
        ticket.DueDate = DateTime.UtcNow.AddHours(8);
        ReturnCandidates(ticket);

        var breaches = await CreateService().RunAsync();

        Assert.Equal(1, breaches);
        Assert.NotNull(ticket.ResponseBreachedAt);
        Assert.Null(ticket.ResolutionBreachedAt);

        Assert.NotNull(_saved);
        Assert.Equal(2, _saved!.Count);
        Assert.All(_saved, n => Assert.Equal(NotificationType.SlaResponseBreach, n.Type));
        Assert.Equal(new[] { "staff-1", "staff-2" }, _saved.Select(n => n.UserId).OrderBy(x => x));
    }

    [Fact]
    public async Task A_resolution_breach_alerts_the_assignee_and_the_super_admins()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.InProgress, assignedTo: "staff-1");
        ticket.ResponseDueDate = DateTime.UtcNow.AddHours(-2);
        ticket.FirstRespondedAt = DateTime.UtcNow.AddMinutes(-100);   // answered in time
        ticket.DueDate = DateTime.UtcNow.AddMinutes(-5);
        ReturnCandidates(ticket);

        var breaches = await CreateService().RunAsync();

        Assert.Equal(1, breaches);
        Assert.Null(ticket.ResponseBreachedAt);
        Assert.NotNull(ticket.ResolutionBreachedAt);

        Assert.Equal(2, _saved!.Count);
        Assert.All(_saved, n => Assert.Equal(NotificationType.SlaResolutionBreach, n.Type));
        Assert.Equal(new[] { "admin-1", "staff-1" }, _saved.Select(n => n.UserId).OrderBy(x => x));
    }

    [Fact]
    public async Task A_ticket_breaching_both_deadlines_is_flagged_for_both()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.PendingAssignment);
        ticket.ResponseDueDate = DateTime.UtcNow.AddHours(-5);
        ticket.DueDate = DateTime.UtcNow.AddHours(-1);
        ReturnCandidates(ticket);

        var breaches = await CreateService().RunAsync();

        Assert.Equal(2, breaches);
        Assert.NotNull(ticket.ResponseBreachedAt);
        Assert.NotNull(ticket.ResolutionBreachedAt);
    }

    [Fact]
    public async Task A_breach_that_was_already_flagged_is_not_notified_again()
    {
        var ticket = TestData.CreateTicket(status: TicketStatus.PendingAssignment);
        ticket.ResponseDueDate = DateTime.UtcNow.AddHours(-3);
        ticket.ResponseBreachedAt = DateTime.UtcNow.AddHours(-2);   // flagged earlier
        ticket.DueDate = DateTime.UtcNow.AddHours(8);
        ReturnCandidates(ticket);

        var breaches = await CreateService().RunAsync();

        Assert.Equal(0, breaches);
        Assert.Empty(_saved!);
    }

    [Fact]
    public async Task Nothing_is_saved_when_no_ticket_is_overdue()
    {
        ReturnCandidates();

        var breaches = await CreateService().RunAsync();

        Assert.Equal(0, breaches);
        await _tickets.DidNotReceive().SaveEscalationAsync(Arg.Any<IEnumerable<Notification>>());
    }
}