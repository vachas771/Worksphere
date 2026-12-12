namespace ResolveX.Application.DTOs.Assets;

public class AssignAssetDto
{
    /// <summary>The user who receives the asset. Send null to return the asset to stock.</summary>
    public string? UserId { get; set; }
}