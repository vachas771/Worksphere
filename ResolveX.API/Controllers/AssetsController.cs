using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Assets;
using ResolveX.Application.DTOs.Common;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/assets")]
[Authorize]
public class AssetsController : ControllerBase
{
    private readonly IAssetService _assetService;

    public AssetsController(IAssetService assetService)
    {
        _assetService = assetService;
    }

    /// <summary>The asset registry (paged, filterable). IT Support and Super Admin.</summary>
    [HttpGet]
    [Authorize(Roles = Roles.AssetManagers)]
    [ProducesResponseType(typeof(PagedResponse<AssetDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAll([FromQuery] AssetListQueryDto query)
    {
        return Ok(await _assetService.GetPagedAsync(query));
    }

    /// <summary>The assets assigned to the caller (use one when creating a ticket).</summary>
    [HttpGet("my")]
    [ProducesResponseType(typeof(IReadOnlyList<AssetDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine()
    {
        return Ok(await _assetService.GetMineAsync());
    }

    /// <summary>One asset. Allowed for asset managers and for the person it is assigned to.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AssetDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id)
    {
        return Ok(await _assetService.GetByIdAsync(id));
    }

    /// <summary>Registers a new asset. IT Support and Super Admin.</summary>
    [HttpPost]
    [Authorize(Roles = Roles.AssetManagers)]
    [ProducesResponseType(typeof(AssetDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreateAssetDto request)
    {
        var created = await _assetService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    /// <summary>Changes an asset's name, type, serial number, status or purchase date. The tag cannot change.</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.AssetManagers)]
    [ProducesResponseType(typeof(AssetDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateAssetDto request)
    {
        return Ok(await _assetService.UpdateAsync(id, request));
    }

    /// <summary>Gives the asset to a user, or returns it to stock (userId = null).</summary>
    [HttpPut("{id:int}/assignment")]
    [Authorize(Roles = Roles.AssetManagers)]
    [ProducesResponseType(typeof(AssetDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Assign(int id, [FromBody] AssignAssetDto request)
    {
        return Ok(await _assetService.AssignAsync(id, request));
    }

    /// <summary>Deletes an asset that no ticket refers to. Super Admin only. Otherwise retire it.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.SuperAdmin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(int id)
    {
        await _assetService.DeleteAsync(id);
        return NoContent();
    }
}