using Microsoft.EntityFrameworkCore;
using PermitFlow.Api.Data;
using PermitFlow.Api.Domain.Entities;
using PermitFlow.Api.Domain.Enums;
using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Api.Services;

/// <summary>Implements permit application business logic.</summary>
public class PermitService : IPermitService
{
    private readonly PermitFlowDbContext _db;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<PermitService> _logger;

    public PermitService(
        PermitFlowDbContext db,
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        ILogger<PermitService> logger)
    {
        _db = db;
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    /// <inheritdoc/>
    public async Task<PagedResponse<PermitSummaryResponse>> GetPermitsAsync(
        int page,
        int pageSize,
        string? status,
        string? type,
        string? search,
        CancellationToken ct = default)
    {
        var query = _db.Permits
            .Include(p => p.Documents)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) &&
            Enum.TryParse<PermitStatus>(status, ignoreCase: true, out var parsedStatus))
        {
            query = query.Where(p => p.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(type) &&
            Enum.TryParse<PermitType>(type, ignoreCase: true, out var parsedType))
        {
            query = query.Where(p => p.PermitType == parsedType);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var lower = search.ToLower();
            query = query.Where(p =>
                p.ApplicantName.ToLower().Contains(lower) ||
                p.ApplicantEmail.ToLower().Contains(lower));
        }

        var totalCount = await query.CountAsync(ct);

        var permits = await query
            .OrderByDescending(p => p.SubmittedDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResponse<PermitSummaryResponse>
        {
            Items = permits.Select(MapToSummary).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    /// <inheritdoc/>
    public async Task<PermitResponse?> GetPermitByIdAsync(int id, CancellationToken ct = default)
    {
        var permit = await _db.Permits
            .Include(p => p.Documents)
            .Include(p => p.WorkflowLogs.OrderBy(l => l.Timestamp))
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        return permit is null ? null : MapToResponse(permit);
    }

    /// <inheritdoc/>
    public async Task<PermitResponse> CreatePermitAsync(CreatePermitRequest request, CancellationToken ct = default)
    {
        var permit = new PermitApplication
        {
            ApplicantName = request.ApplicantName,
            ApplicantEmail = request.ApplicantEmail,
            PermitType = request.PermitType,
            Status = PermitStatus.Submitted,
            SubmittedDate = DateTime.UtcNow,
            Notes = request.Notes,
            EstimatedCompletionDate = request.EstimatedCompletionDate,
            IsDeleted = false
        };

        permit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = "Application Submitted",
            Timestamp = DateTime.UtcNow,
            AutomatedBy = null,
            Details = $"Permit application submitted by {request.ApplicantName}."
        });

        _db.Permits.Add(permit);
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Permit {PermitId} created for {Email}.", permit.Id, request.ApplicantEmail);

        return MapToResponse(permit);
    }

    /// <inheritdoc/>
    public async Task<PermitResponse?> UpdateStatusAsync(
        int id,
        UpdatePermitStatusRequest request,
        CancellationToken ct = default)
    {
        var permit = await _db.Permits
            .Include(p => p.Documents)
            .Include(p => p.WorkflowLogs)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (permit is null) return null;

        var oldStatus = permit.Status;
        permit.Status = request.Status;

        if (request.AssignedReviewer is not null)
            permit.AssignedReviewer = request.AssignedReviewer;

        if (request.Notes is not null)
            permit.Notes = request.Notes;

        if (request.EstimatedCompletionDate.HasValue)
            permit.EstimatedCompletionDate = request.EstimatedCompletionDate;

        permit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = $"Status changed to {request.Status}",
            Timestamp = DateTime.UtcNow,
            AutomatedBy = null,
            Details = $"Status updated from {oldStatus} to {request.Status}." +
                      (request.Notes is not null ? $" Notes: {request.Notes}" : string.Empty)
        });

        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Permit {PermitId} status updated to {Status}.", id, request.Status);

        await TriggerPowerAutomateWebhookAsync(permit, request.Status, ct);

        return MapToResponse(permit);
    }

    /// <inheritdoc/>
    public async Task<bool> NotifyAutomationAsync(int id, NotifyPermitRequest request, CancellationToken ct = default)
    {
        var permit = await _db.Permits
            .Include(p => p.WorkflowLogs)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (permit is null) return false;

        permit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = request.Action,
            Timestamp = DateTime.UtcNow,
            AutomatedBy = "PowerAutomate",
            Details = request.Details
        });

        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("PowerAutomate notification received for permit {PermitId}: {Action}.", id, request.Action);
        return true;
    }

    /// <inheritdoc/>
    public async Task<bool> DeletePermitAsync(int id, CancellationToken ct = default)
    {
        var permit = await _db.Permits
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (permit is null) return false;

        permit.IsDeleted = true;
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Permit {PermitId} soft-deleted.", id);
        return true;
    }

    // ── Private helpers ─────────────────────────────────────────────────────

    private async Task TriggerPowerAutomateWebhookAsync(
        PermitApplication permit,
        PermitStatus newStatus,
        CancellationToken ct)
    {
        var webhookUrl = _config["PowerAutomate:WebhookUrl"];
        if (string.IsNullOrWhiteSpace(webhookUrl))
        {
            _logger.LogWarning("PowerAutomate:WebhookUrl is not configured — skipping webhook call.");
            return;
        }

        try
        {
            var client = _httpClientFactory.CreateClient("PowerAutomate");
            var payload = new
            {
                permitId = permit.Id,
                applicantName = permit.ApplicantName,
                applicantEmail = permit.ApplicantEmail,
                permitType = permit.PermitType.ToString(),
                newStatus = newStatus.ToString(),
                timestamp = DateTime.UtcNow
            };
            var response = await client.PostAsJsonAsync(webhookUrl, payload, ct);
            if (!response.IsSuccessStatusCode)
                _logger.LogWarning("PowerAutomate webhook returned {StatusCode} for permit {PermitId}.",
                    response.StatusCode, permit.Id);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to call PowerAutomate webhook for permit {PermitId}.", permit.Id);
        }
    }

    private static PermitSummaryResponse MapToSummary(PermitApplication p) => new()
    {
        Id = p.Id,
        ApplicantName = p.ApplicantName,
        ApplicantEmail = p.ApplicantEmail,
        PermitType = p.PermitType.ToString(),
        Status = p.Status.ToString(),
        SubmittedDate = p.SubmittedDate,
        AssignedReviewer = p.AssignedReviewer,
        ProcessingDays = p.ProcessingDays,
        DocumentCount = p.Documents.Count
    };

    internal static PermitResponse MapToResponse(PermitApplication p) => new()
    {
        Id = p.Id,
        ApplicantName = p.ApplicantName,
        ApplicantEmail = p.ApplicantEmail,
        PermitType = p.PermitType.ToString(),
        Status = p.Status.ToString(),
        SubmittedDate = p.SubmittedDate,
        AssignedReviewer = p.AssignedReviewer,
        Notes = p.Notes,
        EstimatedCompletionDate = p.EstimatedCompletionDate,
        ProcessingDays = p.ProcessingDays,
        Documents = p.Documents.Select(d => new PermitDocumentResponse
        {
            Id = d.Id,
            DocumentType = d.DocumentType,
            Uploaded = d.Uploaded,
            FilePath = d.FilePath,
            UploadedAt = d.UploadedAt
        }).ToList(),
        WorkflowLogs = p.WorkflowLogs.OrderBy(l => l.Timestamp).Select(l => new WorkflowLogResponse
        {
            Id = l.Id,
            Action = l.Action,
            Timestamp = l.Timestamp,
            AutomatedBy = l.AutomatedBy,
            Details = l.Details
        }).ToList()
    };
}
