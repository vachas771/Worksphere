using ResolveX.Application.DTOs.Assets;
using ResolveX.Application.DTOs.Common;

namespace ResolveX.Application.Interfaces;

public interface IAssetService
{
    Task<PagedResponse<AssetDto>> GetPagedAsync(AssetListQueryDto query);
    Task<IReadOnlyList<AssetDto>> GetMineAsync();
    Task<AssetDto> GetByIdAsync(int id);
    Task<AssetDto> CreateAsync(CreateAssetDto request);
    Task<AssetDto> UpdateAsync(int id, UpdateAssetDto request);
    Task<AssetDto> AssignAsync(int id, AssignAssetDto request);
    Task DeleteAsync(int id);
}