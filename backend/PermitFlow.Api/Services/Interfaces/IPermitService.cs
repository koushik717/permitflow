using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;

namespace PermitFlow.Api.Services.Interfaces;

/// <summary>Service interface for permit application operations.</summary>
public interface IPermitService
{
    Task<PagedResponse<PermitSummaryResponse>> GetPermitsAsync(
        int page,
        int pageSize,
        string? status,
        string? type,
        string? search,
        CancellationToken ct = default);

    Task<PermitResponse?> GetPermitByIdAsync(int id, CancellationToken ct = default);

    Task<PermitResponse> CreatePermitAsync(CreatePermitRequest request, CancellationToken ct = default);

    Task<PermitResponse?> UpdateStatusAsync(int id, UpdatePermitStatusRequest request, CancellationToken ct = default);

    Task<bool> NotifyAutomationAsync(int id, NotifyPermitRequest request, CancellationToken ct = default);

    Task<bool> DeletePermitAsync(int id, CancellationToken ct = default);
}
