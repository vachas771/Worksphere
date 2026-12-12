using ResolveX.Core.Enums;
using ResolveX.Core.Rules;

namespace ResolveX.Tests.Rules;

public class TicketWorkflowRulesTests
{
    [Theory]
    [InlineData(TicketStatus.Created, TicketStatus.PendingAssignment)]
    [InlineData(TicketStatus.PendingAssignment, TicketStatus.Assigned)]
    [InlineData(TicketStatus.Assigned, TicketStatus.InProgress)]
    [InlineData(TicketStatus.Assigned, TicketStatus.OnHold)]
    [InlineData(TicketStatus.InProgress, TicketStatus.OnHold)]
    [InlineData(TicketStatus.InProgress, TicketStatus.Resolved)]
    [InlineData(TicketStatus.OnHold, TicketStatus.InProgress)]
    [InlineData(TicketStatus.Resolved, TicketStatus.Closed)]
    [InlineData(TicketStatus.Resolved, TicketStatus.Reopened)]
    [InlineData(TicketStatus.Closed, TicketStatus.Reopened)]
    [InlineData(TicketStatus.Reopened, TicketStatus.InProgress)]
    public void Allowed_transitions_are_accepted(TicketStatus from, TicketStatus to)
    {
        Assert.True(TicketWorkflow.CanTransition(from, to));
    }

    [Theory]
    [InlineData(TicketStatus.Created, TicketStatus.Assigned)]
    [InlineData(TicketStatus.PendingAssignment, TicketStatus.InProgress)]
    [InlineData(TicketStatus.PendingAssignment, TicketStatus.Resolved)]
    [InlineData(TicketStatus.Assigned, TicketStatus.Resolved)]
    [InlineData(TicketStatus.InProgress, TicketStatus.Assigned)]
    [InlineData(TicketStatus.OnHold, TicketStatus.Resolved)]
    [InlineData(TicketStatus.Resolved, TicketStatus.InProgress)]
    [InlineData(TicketStatus.Closed, TicketStatus.Resolved)]
    [InlineData(TicketStatus.Closed, TicketStatus.InProgress)]
    [InlineData(TicketStatus.Reopened, TicketStatus.Closed)]
    public void Forbidden_transitions_are_rejected(TicketStatus from, TicketStatus to)
    {
        Assert.False(TicketWorkflow.CanTransition(from, to));
    }

    [Fact]
    public void No_status_can_change_to_itself()
    {
        foreach (var status in Enum.GetValues<TicketStatus>())
        {
            Assert.False(TicketWorkflow.CanTransition(status, status));
        }
    }

    [Theory]
    [InlineData(TicketStatus.PendingAssignment, true)]
    [InlineData(TicketStatus.Assigned, true)]
    [InlineData(TicketStatus.InProgress, true)]
    [InlineData(TicketStatus.OnHold, true)]
    [InlineData(TicketStatus.Reopened, true)]
    [InlineData(TicketStatus.Created, false)]
    [InlineData(TicketStatus.Resolved, false)]
    [InlineData(TicketStatus.Closed, false)]
    public void Only_active_tickets_can_be_assigned(TicketStatus status, bool expected)
    {
        Assert.Equal(expected, TicketWorkflow.CanBeAssigned(status));
    }
}