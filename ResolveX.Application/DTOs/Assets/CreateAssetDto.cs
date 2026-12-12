using System.ComponentModel.DataAnnotations;
using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Assets;

public class CreateAssetDto
{
    /// <summary>The label on the device, e.g. LAP-0001. Stored in upper case. Cannot be changed later.</summary>
    [Required]
    [StringLength(50, MinimumLength = 2)]
    [RegularExpression(@"^[A-Za-z0-9][A-Za-z0-9._/\-]*$",
        ErrorMessage = "The tag may contain only letters, digits and . _ / - (no spaces).")]
    public string AssetTag { get; set; } = string.Empty;

    [Required]
    [StringLength(150, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [EnumDataType(typeof(AssetType))]
    public AssetType AssetType { get; set; }

    [StringLength(100)]
    public string? SerialNumber { get; set; }

    /// <summary>Date of purchase (not in the future).</summary>
    public DateTime? PurchaseDate { get; set; }
}