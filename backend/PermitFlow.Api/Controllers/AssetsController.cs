using Microsoft.AspNetCore.Mvc;
using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Api.Controllers;

/// <summary>Endpoints for managing department assets.</summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class AssetsController : ControllerBase
{
    private readonly IAssetService _assetService;

    public AssetsController(IAssetService assetService) => _assetService = assetService;

    /// <summary>Returns all department assets, optionally filtered by category.</summary>
    /// <param name="category">Optional category filter: Vehicle, Equipment, Software, Facility.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpGet]
    [ProducesResponseType(typeof(List<AssetResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<AssetResponse>>> GetAssets(
        [FromQuery] string? category = null,
        CancellationToken ct = default)
    {
        var assets = await _assetService.GetAssetsAsync(category, ct);
        return Ok(assets);
    }

    /// <summary>Returns a single department asset by ID.</summary>
    /// <param name="id">Asset ID.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AssetResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AssetResponse>> GetAsset(int id, CancellationToken ct = default)
    {
        var asset = await _assetService.GetAssetByIdAsync(id, ct);
        if (asset is null) return NotFound(new { message = $"Asset {id} not found." });
        return Ok(asset);
    }

    /// <summary>Creates a new department asset.</summary>
    /// <param name="request">Asset creation data.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpPost]
    [ProducesResponseType(typeof(AssetResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AssetResponse>> CreateAsset(
        [FromBody] CreateAssetRequest request,
        CancellationToken ct = default)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        if (string.IsNullOrWhiteSpace(request.AssetName))
            return BadRequest(new { message = "AssetName is required." });

        var asset = await _assetService.CreateAssetAsync(request, ct);
        return CreatedAtAction(nameof(GetAsset), new { id = asset.Id }, asset);
    }

    /// <summary>Updates an existing department asset.</summary>
    /// <param name="id">Asset ID.</param>
    /// <param name="request">Updated asset data.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(AssetResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AssetResponse>> UpdateAsset(
        int id,
        [FromBody] CreateAssetRequest request,
        CancellationToken ct = default)
    {
        var asset = await _assetService.UpdateAssetAsync(id, request, ct);
        if (asset is null) return NotFound(new { message = $"Asset {id} not found." });
        return Ok(asset);
    }

    /// <summary>Deletes a department asset.</summary>
    /// <param name="id">Asset ID.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteAsset(int id, CancellationToken ct = default)
    {
        var success = await _assetService.DeleteAssetAsync(id, ct);
        if (!success) return NotFound(new { message = $"Asset {id} not found." });
        return NoContent();
    }
}
