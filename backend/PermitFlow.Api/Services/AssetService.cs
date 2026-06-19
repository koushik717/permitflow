using Microsoft.EntityFrameworkCore;
using PermitFlow.Api.Data;
using PermitFlow.Api.Domain.Entities;
using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Api.Services;

/// <summary>Implements department asset CRUD operations.</summary>
public class AssetService : IAssetService
{
    private readonly PermitFlowDbContext _db;
    private readonly ILogger<AssetService> _logger;

    public AssetService(PermitFlowDbContext db, ILogger<AssetService> logger)
    {
        _db = db;
        _logger = logger;
    }

    /// <inheritdoc/>
    public async Task<List<AssetResponse>> GetAssetsAsync(string? category, CancellationToken ct = default)
    {
        var query = _db.Assets.AsQueryable();

        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(a => a.Category.ToLower() == category.ToLower());

        var assets = await query.OrderBy(a => a.AssetName).ToListAsync(ct);
        return assets.Select(MapToResponse).ToList();
    }

    /// <inheritdoc/>
    public async Task<AssetResponse?> GetAssetByIdAsync(int id, CancellationToken ct = default)
    {
        var asset = await _db.Assets.FindAsync(new object[] { id }, ct);
        return asset is null ? null : MapToResponse(asset);
    }

    /// <inheritdoc/>
    public async Task<AssetResponse> CreateAssetAsync(CreateAssetRequest request, CancellationToken ct = default)
    {
        var asset = new DepartmentAsset
        {
            AssetName = request.AssetName,
            Category = request.Category,
            AssignedTo = request.AssignedTo,
            Status = request.Status,
            LastUpdated = DateTime.UtcNow
        };

        _db.Assets.Add(asset);
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Asset {AssetId} '{AssetName}' created.", asset.Id, asset.AssetName);
        return MapToResponse(asset);
    }

    /// <inheritdoc/>
    public async Task<AssetResponse?> UpdateAssetAsync(int id, CreateAssetRequest request, CancellationToken ct = default)
    {
        var asset = await _db.Assets.FindAsync(new object[] { id }, ct);
        if (asset is null) return null;

        asset.AssetName = request.AssetName;
        asset.Category = request.Category;
        asset.AssignedTo = request.AssignedTo;
        asset.Status = request.Status;
        asset.LastUpdated = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Asset {AssetId} updated.", id);
        return MapToResponse(asset);
    }

    /// <inheritdoc/>
    public async Task<bool> DeleteAssetAsync(int id, CancellationToken ct = default)
    {
        var asset = await _db.Assets.FindAsync(new object[] { id }, ct);
        if (asset is null) return false;

        _db.Assets.Remove(asset);
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Asset {AssetId} deleted.", id);
        return true;
    }

    private static AssetResponse MapToResponse(DepartmentAsset a) => new()
    {
        Id = a.Id,
        AssetName = a.AssetName,
        Category = a.Category,
        AssignedTo = a.AssignedTo,
        Status = a.Status,
        LastUpdated = a.LastUpdated
    };
}
