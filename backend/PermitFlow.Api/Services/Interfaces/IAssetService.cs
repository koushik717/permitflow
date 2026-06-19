using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;

namespace PermitFlow.Api.Services.Interfaces;

/// <summary>Service interface for department asset operations.</summary>
public interface IAssetService
{
    Task<List<AssetResponse>> GetAssetsAsync(string? category, CancellationToken ct = default);

    Task<AssetResponse?> GetAssetByIdAsync(int id, CancellationToken ct = default);

    Task<AssetResponse> CreateAssetAsync(CreateAssetRequest request, CancellationToken ct = default);

    Task<AssetResponse?> UpdateAssetAsync(int id, CreateAssetRequest request, CancellationToken ct = default);

    Task<bool> DeleteAssetAsync(int id, CancellationToken ct = default);
}
