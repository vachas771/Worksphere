using NSubstitute;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Tests.Services;

public class FeedbackServiceTests
{
    private readonly ITicketAccessService _access = Substitute.For<ITicketAccessService>();
    private readonly IFeedbackRepository _feedback = Substitute.For<IFeedbackRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();

    private FeedbackService CreateService() => new(_access, _feedback, _currentUser);

    private Ticket Arrange(Ticket ticket, string userId)
    {
        _currentUser.UserId.Returns(userId);
        _access.GetTicketForViewAsync(ticket.Id).Returns(ticket);
        return ticket;
    }

    [Fact]
    public async Task Only_the_requester_can_rate_a_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1"), "staff-1");

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().SubmitAsync(ticket.Id, new SubmitFeedbackDto { Rating = 5 }));
    }

    [Fact]
    public async Task An_unresolved_ticket_cannot_be_rated()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.InProgress, createdBy: "employee-1"), "employee-1");

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().SubmitAsync(ticket.Id, new SubmitFeedbackDto { Rating = 4 }));
    }

    [Fact]
    public async Task A_ticket_can_only_be_rated_once()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1"), "employee-1");
        _feedback.ExistsForTicketAsync(ticket.Id).Returns(true);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().SubmitAsync(ticket.Id, new SubmitFeedbackDto { Rating = 4 }));
    }

    [Fact]
    public async Task The_requester_can_rate_a_resolved_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Resolved, createdBy: "employee-1"), "employee-1");
        _feedback.ExistsForTicketAsync(ticket.Id).Returns(false);
        _feedback.GetByTicketIdAsync(ticket.Id).Returns(new Feedback
        {
            Id = 1, TicketId = ticket.Id, Rating = 5,
            SubmittedBy = new ApplicationUser { FullName = "Requester" }
        });

        var result = await CreateService().SubmitAsync(ticket.Id, new SubmitFeedbackDto { Rating = 5, Comments = " Great " });

        Assert.Equal(5, result.Rating);
        await _feedback.Received(1).AddAsync(
            Arg.Is<Feedback>(f => f.Rating == 5 && f.Comments == "Great" && f.SubmittedByUserId == "employee-1"),
            Arg.Is<IEnumerable<TicketHistory>>(h => h.Single().Action == TicketHistoryAction.FeedbackSubmitted));
    }
}