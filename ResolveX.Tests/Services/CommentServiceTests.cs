using NSubstitute;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Tests.Services;

public class CommentServiceTests
{
    private readonly ITicketAccessService _access = Substitute.For<ITicketAccessService>();
    private readonly ICommentRepository _comments = Substitute.For<ICommentRepository>();
    private readonly ITicketRepository _tickets = Substitute.For<ITicketRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();

    private CommentService CreateService() => new(_access, _comments, _tickets, _currentUser);

    private Ticket Arrange(Ticket ticket, string userId, bool canManage)
    {
        _currentUser.UserId.Returns(userId);
        _access.GetTicketForViewAsync(ticket.Id).Returns(ticket);
        _access.CanManageAsync(ticket).Returns(canManage);

        _comments.GetByIdWithAuthorAsync(Arg.Any<int>()).Returns(new Comment
        {
            Id = 1, TicketId = ticket.Id, AuthorId = userId, Content = "hello",
            Author = new ApplicationUser { FullName = "Author" }
        });
        _comments.GetByTicketIdAsync(Arg.Any<int>(), Arg.Any<bool>()).Returns(new List<Comment>());

        return ticket;
    }

    [Fact]
    public async Task A_requester_cannot_write_an_internal_note()
    {
        var ticket = Arrange(TestData.CreateTicket(createdBy: "employee-1"), "employee-1", canManage: false);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().AddAsync(ticket.Id, new CreateCommentDto { Content = "secret", IsInternal = true }));
    }

    [Fact]
    public async Task Nobody_can_comment_on_a_closed_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(status: TicketStatus.Closed, createdBy: "employee-1"), "employee-1", false);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().AddAsync(ticket.Id, new CreateCommentDto { Content = "hello" }));
    }

    [Fact]
    public async Task A_public_reply_from_staff_counts_as_the_first_response()
    {
        var ticket = Arrange(TestData.CreateTicket(createdBy: "employee-1"), "staff-1", canManage: true);

        await CreateService().AddAsync(ticket.Id, new CreateCommentDto { Content = "Looking into it" });

        await _tickets.Received(1).MarkFirstRespondedAsync(ticket.Id, Arg.Any<DateTime>());
        await _comments.Received(1).AddAsync(
            Arg.Any<Comment>(),
            Arg.Is<IEnumerable<TicketHistory>>(h => h.Count() == 1 && h.First().Action == TicketHistoryAction.CommentAdded));
    }

    [Fact]
    public async Task An_internal_note_is_not_a_response_and_leaves_no_history()
    {
        var ticket = Arrange(TestData.CreateTicket(createdBy: "employee-1"), "staff-1", canManage: true);

        await CreateService().AddAsync(ticket.Id, new CreateCommentDto { Content = "Checked the logs", IsInternal = true });

        await _tickets.DidNotReceive().MarkFirstRespondedAsync(Arg.Any<int>(), Arg.Any<DateTime>());
        await _comments.Received(1).AddAsync(Arg.Any<Comment>(), Arg.Is<IEnumerable<TicketHistory>>(h => !h.Any()));
    }

    [Fact]
    public async Task A_comment_by_the_requester_is_not_a_response()
    {
        var ticket = Arrange(TestData.CreateTicket(createdBy: "employee-1"), "employee-1", canManage: false);

        await CreateService().AddAsync(ticket.Id, new CreateCommentDto { Content = "Any news?" });

        await _tickets.DidNotReceive().MarkFirstRespondedAsync(Arg.Any<int>(), Arg.Any<DateTime>());
    }

    [Fact]
    public async Task Internal_notes_are_hidden_from_people_who_cannot_manage_the_ticket()
    {
        var ticket = Arrange(TestData.CreateTicket(createdBy: "employee-1"), "employee-1", canManage: false);

        await CreateService().GetByTicketAsync(ticket.Id);

        await _comments.Received(1).GetByTicketIdAsync(ticket.Id, false);
    }

    [Fact]
    public async Task Staff_who_manage_the_ticket_see_internal_notes()
    {
        var ticket = Arrange(TestData.CreateTicket(createdBy: "employee-1"), "staff-1", canManage: true);

        await CreateService().GetByTicketAsync(ticket.Id);

        await _comments.Received(1).GetByTicketIdAsync(ticket.Id, true);
    }
}