using Microsoft.AspNetCore.Mvc;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Api.Controllers;

/// <summary>Endpoints for permit workflow reports and analytics.</summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;

    public ReportsController(IReportService reportService) => _reportService = reportService;

    /// <summary>
    /// Returns a summary report with totals by status, by type, average processing days,
    /// automation rate, and weekly volume for the last 12 weeks.
    /// </summary>
    /// <param name="ct">Cancellation token.</param>
    [HttpGet("summary")]
    [ProducesResponseType(typeof(SummaryReportResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<SummaryReportResponse>> GetSummary(CancellationToken ct = default)
    {
        var summary = await _reportService.GetSummaryAsync(ct);
        return Ok(summary);
    }

    /// <summary>Returns the last 20 workflow log entries with associated permit information.</summary>
    /// <param name="ct">Cancellation token.</param>
    [HttpGet("recent-activity")]
    [ProducesResponseType(typeof(List<RecentActivityResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<RecentActivityResponse>>> GetRecentActivity(CancellationToken ct = default)
    {
        var activity = await _reportService.GetRecentActivityAsync(ct);
        return Ok(activity);
    }
}
