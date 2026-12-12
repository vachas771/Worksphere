using ResolveX.Core.Entities;
using ResolveX.Core.Models;

namespace ResolveX.Core.Interfaces;

public interface IAssetRepository
{
    Task<(List<Asset> Items, int TotalCount)> GetPagedAsync(AssetFilter filter);
    Task<List<Asset>> GetAssignedToUserAsync(string userId);

    /// <summary>Read-only, with the assigned user loaded.</summary>
    Task<Asset?> GetByIdAsync(int id);

    /// <summary>Tracked, for changing.</summary>
    Task<Asset?> GetByIdForUpdateAsync(int id);

    Task<bool> TagExistsAsync(string assetTag, int? excludeId = null);
    Task<bool> SerialNumberExistsAsync(string serialNumber, int? excludeId = null);
    Task<bool> HasTicketsAsync(int assetId);

    Task AddAsync(Asset asset);
    Task UpdateAsync(Asset asset);
    Task DeleteAsync(Asset asset);
}