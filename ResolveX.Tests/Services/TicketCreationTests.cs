using NSubstitute;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Tests.Services;

public class TicketCreationTests
{
    private readonly ITicketRepository _tickets = Substitute.For<ITicketRepository>();
    private readonly ICategoryRepository _categories = Substitute.For<ICategoryRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();
    private readonly ISlaPolicyService _sla = Substitute.For<ISlaPolicyService>();
    private readonly ITicketAccessService _access = Substitute.For<ITicketAccessService>();
    private readonly IAssetRepository _assets = Substitute.For<IAssetRepository>();
    private Ticket? _added;

    public TicketCreationTests()
    {
        _currentUser.UserId.Returns("employee-1");

        _categories.GetByIdAsync(1).Returns(new Category
        {
            Id = 1, Name = "VPN", IsActive = true, DepartmentId = 1,
            Department = new Department { Id = 1, Name = "IT Support", IsActive = true, IsSupportDepartment = true }
        });

        // Remember the ticket the service asks to save.
        _tickets
            .When(t => t.AddAsync(Arg.Any<Ticket>(), Arg.Any<IEnumerable<TicketHistory>>()))
            .Do(call => _added = call.Arg<Ticket>());

        // The service reloads the saved ticket to build its response.
        _tickets.GetByIdWithDetailsAsync(Arg.Any<int>()).Returns(TestData.CreateTicket());
    }

    private TicketService CreateService() =>
        new(_tickets, _categories, _users, _currentUser, _sla, _access, _assets);

    private static CreateTicketDto Request(int? assetId = null) => new()
    {
        Title = "VPN not connecting",
        Description = "The VPN client shows an error since this morning.",
        CategoryId = 1,
        Priority = TicketPriority.High,
        AssetId = assetId
    };

    [Fact]
    public async Task A_ticket_without_an_asset_does_not_look_one_up()
    {
        await CreateService().CreateAsync(Request());

        Assert.NotNull(_added);
        Assert.Null(_added!.AssetId);
        await _assets.DidNotReceive().GetByIdAsync(Arg.Any<int>());
    }

    [Fact]
    public async Task A_missing_asset_is_rejected()
    {
        _assets.GetByIdAsync(5).Returns((Asset?)null);

        await Assert.ThrowsAsync<BadRequestException>(() => CreateService().CreateAsync(Request(assetId: 5)));
    }

    [Fact]
    public async Task An_asset_assigned_to_someone_else_cannot_be_linked()
    {
        _assets.GetByIdAsync(5).Returns(new Asset { Id = 5, AssignedToUserId = "employee-2", Status = AssetStatus.Active });

        await Assert.ThrowsAsync<BadRequestException>(() => CreateService().CreateAsync(Request(assetId: 5)));
        await _tickets.DidNotReceive().AddAsync(Arg.Any<Ticket>(), Arg.Any<IEnumerable<TicketHistory>>());
    }

    [Fact]
    public async Task A_retired_asset_cannot_be_linked()
    {
        _assets.GetByIdAsync(5).Returns(new Asset { Id = 5, AssignedToUserId = "employee-1", Status = AssetStatus.Retired });

        await Assert.ThrowsAsync<BadRequestException>(() => CreateService().CreateAsync(Request(assetId: 5)));
    }

    [Fact]
    public async Task The_owner_can_link_their_own_asset()
    {
        _assets.GetByIdAsync(5).Returns(new Asset { Id = 5, AssignedToUserId = "employee-1", Status = AssetStatus.InRepair });

        await CreateService().CreateAsync(Request(assetId: 5));

        Assert.Equal(5, _added!.AssetId);
    }
}