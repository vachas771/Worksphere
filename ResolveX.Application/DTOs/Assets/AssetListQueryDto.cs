using System.ComponentModel.DataAnnotations;
using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Assets;

public class AssetListQueryDto
{
    [StringLength(100)]
    public string? Search { get; set; }

    [EnumDataType(typeof(AssetType))]
    public AssetType? AssetType { get; set; }

    [EnumDataType(typeof(AssetStatus))]
    public AssetStatus? Status { get; set; }

    public string? AssignedToUserId { get; set; }

    /// <summary>true = only assets nobody has.</summary>
    public bool? Unassigned { get; set; }

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
}