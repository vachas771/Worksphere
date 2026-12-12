using NSubstitute;
using ResolveX.Application.DTOs.Assets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Tests.Services;

public class AssetServiceTests
{
    private readonly IAssetRepository _assets = Substitute.For<IAssetRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly ICurrentUserService _currentUser = Substitute.For<ICurrentUserService>();

    private AssetService CreateService() => new(_assets, _users, _currentUser);

    private static Asset CreateAsset(int id = 1, string? assignedTo = null, AssetStatus status = AssetStatus.Active) => new()
    {
        Id = id,
        AssetTag = "LAP-0001",
        Name = "Dell Latitude",
        AssetType = AssetType.Laptop,
        Status = status,
        AssignedToUserId = assignedTo,
        AssignedToUser = assignedTo is null ? null : new ApplicationUser { Id = assignedTo, FullName = "Owner" }
    };

    private void ArrangeForUpdate(Asset asset)
    {
        _assets.GetByIdForUpdateAsync(asset.Id).Returns(asset);
        _assets.GetByIdAsync(asset.Id).Returns(asset);
    }

    // ------------------------------------------------------------ create

    [Fact]
    public async Task A_duplicate_tag_is_a_conflict()
    {
        _assets.TagExistsAsync("LAP-0001", Arg.Any<int?>()).Returns(true);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().CreateAsync(new CreateAssetDto { AssetTag = "lap-0001", Name = "Dell", AssetType = AssetType.Laptop }));
    }

    [Fact]
    public async Task A_duplicate_serial_number_is_a_conflict()
    {
        _assets.SerialNumberExistsAsync("SN1", Arg.Any<int?>()).Returns(true);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().CreateAsync(new CreateAssetDto
            {
                AssetTag = "LAP-0002", Name = "Dell", AssetType = AssetType.Laptop, SerialNumber = "SN1"
            }));
    }

    [Fact]
    public async Task A_purchase_date_in_the_future_is_rejected()
    {
        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().CreateAsync(new CreateAssetDto
            {
                AssetTag = "LAP-0003", Name = "Dell", AssetType = AssetType.Laptop,
                PurchaseDate = DateTime.UtcNow.AddDays(10)
            }));
    }

    [Fact]
    public async Task The_tag_is_stored_in_upper_case_and_the_asset_starts_active()
    {
        _assets.GetByIdAsync(Arg.Any<int>()).Returns(CreateAsset());

        await CreateService().CreateAsync(new CreateAssetDto
        {
            AssetTag = "  lap-0001 ", Name = "  Dell Latitude ", AssetType = AssetType.Laptop
        });

        await _assets.Received(1).AddAsync(Arg.Is<Asset>(a =>
            a.AssetTag == "LAP-0001" && a.Name == "Dell Latitude" && a.Status == AssetStatus.Active));
    }

    // ------------------------------------------------------------ update

    [Fact]
    public async Task An_assigned_asset_cannot_be_retired()
    {
        var asset = CreateAsset(assignedTo: "employee-1");
        ArrangeForUpdate(asset);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().UpdateAsync(asset.Id, new UpdateAssetDto
            {
                Name = "Dell", AssetType = AssetType.Laptop, Status = AssetStatus.Retired
            }));
    }

    [Fact]
    public async Task An_unassigned_asset_can_be_retired()
    {
        var asset = CreateAsset();
        ArrangeForUpdate(asset);

        await CreateService().UpdateAsync(asset.Id, new UpdateAssetDto
        {
            Name = "Dell", AssetType = AssetType.Laptop, Status = AssetStatus.Retired
        });

        Assert.Equal(AssetStatus.Retired, asset.Status);
    }

    // ------------------------------------------------------------ assignment

    [Fact]
    public async Task A_retired_asset_cannot_be_assigned()
    {
        var asset = CreateAsset(status: AssetStatus.Retired);
        ArrangeForUpdate(asset);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().AssignAsync(asset.Id, new AssignAssetDto { UserId = "employee-1" }));
    }

    [Fact]
    public async Task An_asset_cannot_be_given_to_an_unknown_user()
    {
        var asset = CreateAsset();
        ArrangeForUpdate(asset);
        _users.GetSummaryAsync("ghost").Returns((UserSummary?)null);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().AssignAsync(asset.Id, new AssignAssetDto { UserId = "ghost" }));
    }

    [Fact]
    public async Task An_asset_cannot_be_given_to_an_inactive_user()
    {
        var asset = CreateAsset();
        ArrangeForUpdate(asset);
        _users.GetSummaryAsync("employee-9").Returns(new UserSummary { Id = "employee-9", FullName = "Gone", IsActive = false });

        await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateService().AssignAsync(asset.Id, new AssignAssetDto { UserId = "employee-9" }));
    }

    [Fact]
    public async Task An_asset_can_be_given_to_an_active_user()
    {
        var asset = CreateAsset();
        ArrangeForUpdate(asset);
        _users.GetSummaryAsync("employee-1").Returns(new UserSummary { Id = "employee-1", FullName = "Emp", IsActive = true });

        await CreateService().AssignAsync(asset.Id, new AssignAssetDto { UserId = "employee-1" });

        Assert.Equal("employee-1", asset.AssignedToUserId);
    }

    [Fact]
    public async Task A_null_user_returns_the_asset_to_stock()
    {
        var asset = CreateAsset(assignedTo: "employee-1");
        ArrangeForUpdate(asset);

        await CreateService().AssignAsync(asset.Id, new AssignAssetDto { UserId = null });

        Assert.Null(asset.AssignedToUserId);
    }

    // ------------------------------------------------------------ viewing and deleting

    [Fact]
    public async Task Another_employee_cannot_view_the_asset()
    {
        _currentUser.UserId.Returns("employee-2");
        _assets.GetByIdAsync(1).Returns(CreateAsset(assignedTo: "employee-1"));

        await Assert.ThrowsAsync<ForbiddenException>(() => CreateService().GetByIdAsync(1));
    }

    [Fact]
    public async Task The_assigned_employee_can_view_the_asset()
    {
        _currentUser.UserId.Returns("employee-1");
        _assets.GetByIdAsync(1).Returns(CreateAsset(assignedTo: "employee-1"));

        var dto = await CreateService().GetByIdAsync(1);

        Assert.Equal("LAP-0001", dto.AssetTag);
    }

    [Fact]
    public async Task IT_support_can_view_any_asset()
    {
        _currentUser.UserId.Returns("staff-1");
        _currentUser.IsInRole(Roles.ITSupport).Returns(true);
        _assets.GetByIdAsync(1).Returns(CreateAsset(assignedTo: "employee-1"));

        var dto = await CreateService().GetByIdAsync(1);

        Assert.Equal(1, dto.Id);
    }

    [Fact]
    public async Task An_asset_with_tickets_cannot_be_deleted()
    {
        var asset = CreateAsset();
        ArrangeForUpdate(asset);
        _assets.HasTicketsAsync(asset.Id).Returns(true);

        await Assert.ThrowsAsync<ConflictException>(() => CreateService().DeleteAsync(asset.Id));
        await _assets.DidNotReceive().DeleteAsync(Arg.Any<Asset>());
    }

    [Fact]
    public async Task An_unused_asset_can_be_deleted()
    {
        var asset = CreateAsset();
        ArrangeForUpdate(asset);
        _assets.HasTicketsAsync(asset.Id).Returns(false);

        await CreateService().DeleteAsync(asset.Id);

        await _assets.Received(1).DeleteAsync(asset);
    }
}