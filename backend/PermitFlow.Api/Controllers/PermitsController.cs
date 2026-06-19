using Microsoft.AspNetCore.Mvc;
using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Api.Controllers;

/// <summary>Endpoints for managing permit applications.</summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class PermitsController : ControllerBase
{
    private readonly IPermitService _permitService;
    private readonly ILogger<PermitsController> _logger;

    public PermitsController(IPermitService permitService, ILogger<PermitsController> logger)
    {
        _permitService = permitService;
        _logger = logger;
    }

    /// <summary>Returns a paginated list of permit applications.</summary>
    /// <param name="page">Page number (1-based).</param>
    /// <param name="pageSize">Number of results per page (max 100).</param>
    /// <param name="status">Optional status filter (e.g. Submitted, Approved).</param>
    /// <param name="type">Optional permit type filter (e.g. Building, Grading).</param>
    /// <param name="search">Optional text search on applicant name/email.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PermitSummaryResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResponse<PermitSummaryResponse>>> GetPermits(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        [FromQuery] string? type = null,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var result = await _permitService.GetPermitsAsync(page, pageSize, status, type, search, ct);
        return Ok(result);
    }

    /// <summary>Returns a single permit with all documents and workflow logs.</summary>
    /// <param name="id">Permit ID.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(PermitResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PermitResponse>> GetPermit(int id, CancellationToken ct = default)
    {
        var permit = await _permitService.GetPermitByIdAsync(id, ct);
        if (permit is null) return NotFound(new { message = $"Permit {id} not found." });
        return Ok(permit);
    }

    /// <summary>Creates a new permit application.</summary>
    /// <param name="request">Permit creation data.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpPost]
    [ProducesResponseType(typeof(PermitResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PermitResponse>> CreatePermit(
        [FromBody] CreatePermitRequest request,
        CancellationToken ct = default)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        if (string.IsNullOrWhiteSpace(request.ApplicantName))
            return BadRequest(new { message = "ApplicantName is required." });

        if (string.IsNullOrWhiteSpace(request.ApplicantEmail))
            return BadRequest(new { message = "ApplicantEmail is required." });

        var permit = await _permitService.CreatePermitAsync(request, ct);
        return CreatedAtAction(nameof(GetPermit), new { id = permit.Id }, permit);
    }

    /// <summary>Updates the status of a permit application.</summary>
    /// <param name="id">Permit ID.</param>
    /// <param name="request">Status update data.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpPut("{id:int}/status")]
    [ProducesResponseType(typeof(PermitResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PermitResponse>> UpdateStatus(
        int id,
        [FromBody] UpdatePermitStatusRequest request,
        CancellationToken ct = default)
    {
        var permit = await _permitService.UpdateStatusAsync(id, request, ct);
        if (permit is null) return NotFound(new { message = $"Permit {id} not found." });
        return Ok(permit);
    }

    /// <summary>Called by Power Automate to confirm that automation ran for a permit.</summary>
    /// <param name="id">Permit ID.</param>
    /// <param name="request">Notification data from Power Automate.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpPost("{id:int}/notify")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> NotifyAutomation(
        int id,
        [FromBody] NotifyPermitRequest request,
        CancellationToken ct = default)
    {
        var success = await _permitService.NotifyAutomationAsync(id, request, ct);
        if (!success) return NotFound(new { message = $"Permit {id} not found." });
        return NoContent();
    }

    /// <summary>Soft-deletes a permit application.</summary>
    /// <param name="id">Permit ID.</param>
    /// <param name="ct">Cancellation token.</param>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeletePermit(int id, CancellationToken ct = default)
    {
        var success = await _permitService.DeletePermitAsync(id, ct);
        if (!success) return NotFound(new { message = $"Permit {id} not found." });
        return NoContent();
    }
}
