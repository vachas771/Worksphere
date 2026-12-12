using ResolveX.Application.DTOs.Assets;
using ResolveX.Application.DTOs.Common;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Application.Services;

public class AssetService : IAssetService
{
    private readonly IAssetRepository _assets;
    private readonly IUserRepository _users;
    private readonly ICurrentUserService _currentUser;

    public AssetService(IAssetRepository assets, IUserRepository users, ICurrentUserService currentUser)
    {
        _assets = assets;
        _users = users;
        _currentUser = currentUser;
    }

    public async Task<PagedResponse<AssetDto>> GetPagedAsync(AssetListQueryDto query)
    {
        var filter = new AssetFilter
        {
            Search = query.Search,
            AssetType = query.AssetType,
            Status = query.Status,
            AssignedToUserId = query.AssignedToUserId,
            Unassigned = query.Unassigned,
            Page = query.Page,
            PageSize = query.PageSize
        };

        var (items, totalCount) = await _assets.GetPagedAsync(filter);

        return new PagedResponse<AssetDto>
        {
            Items = items.Select(ToDto).ToList(),
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<IReadOnlyList<AssetDto>> GetMineAsync()
    {
        var items = await _assets.GetAssignedToUserAsync(_currentUser.UserId);
        return items.Select(ToDto).ToList();
    }

    public async Task<AssetDto> GetByIdAsync(int id)
    {
        var asset = await _assets.GetByIdAsync(id)
            ?? throw new NotFoundException($"Asset with id {id} was not found.");

        // Asset managers see every asset; everyone else only their own.
        if (!IsAssetManager() && asset.AssignedToUserId != _currentUser.UserId)
        {
            throw new ForbiddenException("You do not have permission to view this asset.");
        }

        return ToDto(asset);
    }

    public async Task<AssetDto> CreateAsync(CreateAssetDto request)
    {
        var tag = request.AssetTag.Trim().ToUpperInvariant();
        var serial = CleanText(request.SerialNumber);

        if (await _assets.TagExistsAsync(tag))
        {
            throw new ConflictException($"An asset with the tag '{tag}' already exists.");
        }

        if (serial is not null && await _assets.SerialNumberExistsAsync(serial))
        {
            throw new ConflictException($"An asset with the serial number '{serial}' already exists.");
        }

        EnsurePurchaseDateIsValid(request.PurchaseDate);

        var asset = new Asset
        {
            AssetTag = tag,
            Name = request.Name.Trim(),
            AssetType = request.AssetType,
            SerialNumber = serial,
            Status = AssetStatus.Active,
            PurchaseDate = request.PurchaseDate?.Date,
            CreatedAt = DateTime.UtcNow
        };

        await _assets.AddAsync(asset);

        return await ReloadAsync(asset.Id);
    }

    public async Task<AssetDto> UpdateAsync(int id, UpdateAssetDto request)
    {
        var asset = await _assets.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Asset with id {id} was not found.");

        var serial = CleanText(request.SerialNumber);

        if (serial is not null && await _assets.SerialNumberExistsAsync(serial, excludeId: id))
        {
            throw new ConflictException($"An asset with the serial number '{serial}' already exists.");
        }

        if (request.Status == AssetStatus.Retired && asset.AssignedToUserId is not null)
        {
            throw new ConflictException("Unassign the asset before retiring it.");
        }

        EnsurePurchaseDateIsValid(request.PurchaseDate);

        asset.Name = request.Name.Trim();
        asset.AssetType = request.AssetType;
        asset.SerialNumber = serial;
        asset.Status = request.Status;
        asset.PurchaseDate = request.PurchaseDate?.Date;

        await _assets.UpdateAsync(asset);

        return await ReloadAsync(id);
    }

    public async Task<AssetDto> AssignAsync(int id, AssignAssetDto request)
    {
        var asset = await _assets.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Asset with id {id} was not found.");

        if (asset.Status == AssetStatus.Retired)
        {
            throw new BadRequestException("A retired asset cannot be assigned.");
        }

        var userId = CleanText(request.UserId);

        if (userId is null)
        {
            asset.AssignedToUserId = null;   // back to stock
        }
        else
        {
            var user = await _users.GetSummaryAsync(userId)
                ?? throw new BadRequestException("The selected user does not exist.");

            if (!user.IsActive)
            {
                throw new BadRequestException("The selected user's account is inactive.");
            }

            asset.AssignedToUserId = user.Id;
        }

        await _assets.UpdateAsync(asset);

        return await ReloadAsync(id);
    }

    public async Task DeleteAsync(int id)
    {
        var asset = await _assets.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Asset with id {id} was not found.");

        if (await _assets.HasTicketsAsync(id))
        {
            throw new ConflictException(
                "Tickets refer to this asset, so it cannot be deleted. Retire it instead to keep its history.");
        }

        await _assets.DeleteAsync(asset);
    }

    // ---------------------------------------------------------------- helpers

    private bool IsAssetManager() =>
        _currentUser.IsInRole(Roles.SuperAdmin) || _currentUser.IsInRole(Roles.ITSupport);

    private async Task<AssetDto> ReloadAsync(int id)
    {
        var asset = await _assets.GetByIdAsync(id)
            ?? throw new NotFoundException("The asset could not be loaded after saving.");

        return ToDto(asset);
    }

    private static void EnsurePurchaseDateIsValid(DateTime? purchaseDate)
    {
        if (purchaseDate.HasValue && purchaseDate.Value.Date > DateTime.UtcNow.Date)
        {
            throw new BadRequestException("The purchase date cannot be in the future.");
        }
    }

    private static string? CleanText(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static AssetDto ToDto(Asset a) => new()
    {
        Id = a.Id,
        AssetTag = a.AssetTag,
        Name = a.Name,
        AssetType = a.AssetType,
        SerialNumber = a.SerialNumber,
        Status = a.Status,
        AssignedToUserId = a.AssignedToUserId,
        AssignedToName = a.AssignedToUser?.FullName,
        PurchaseDate = a.PurchaseDate,
        CreatedAt = a.CreatedAt
    };
}