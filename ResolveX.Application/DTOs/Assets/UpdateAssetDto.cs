using System.ComponentModel.DataAnnotations;
using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Assets;

public class UpdateAssetDto
{
    [Required]
    [StringLength(150, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [EnumDataType(typeof(AssetType))]
    public AssetType AssetType { get; set; }

    [StringLength(100)]
    public string? SerialNumber { get; set; }

    [EnumDataType(typeof(AssetStatus))]
    public AssetStatus Status { get; set; } = AssetStatus.Active;

    public DateTime? PurchaseDate { get; set; }
}