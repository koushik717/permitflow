using PermitFlow.Api.Models.Responses;

namespace PermitFlow.Api.Services.Interfaces;

/// <summary>Service interface for report generation.</summary>
public interface IReportService
{
    Task<SummaryReportResponse> GetSummaryAsync(CancellationToken ct = default);

    Task<List<RecentActivityResponse>> GetRecentActivityAsync(CancellationToken ct = default);
}
