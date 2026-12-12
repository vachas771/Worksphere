using ResolveX.Core.Enums;

namespace ResolveX.Core.Models;

public class AssetFilter
{
    public string? Search { get; set; }
    public AssetType? AssetType { get; set; }
    public AssetStatus? Status { get; set; }
    public string? AssignedToUserId { get; set; }

    /// <summary>true = only assets nobody has, false/null = no restriction.</summary>
    public bool? Unassigned { get; set; }

    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}