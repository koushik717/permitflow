using Microsoft.EntityFrameworkCore;
using PermitFlow.Api.Data;
using PermitFlow.Api.Domain.Enums;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Api.Services;

/// <summary>Implements report generation logic against the permit database.</summary>
public class ReportService : IReportService
{
    private readonly PermitFlowDbContext _db;

    public ReportService(PermitFlowDbContext db) => _db = db;

    /// <inheritdoc/>
    public async Task<SummaryReportResponse> GetSummaryAsync(CancellationToken ct = default)
    {
        var permits = await _db.Permits
            .Include(p => p.WorkflowLogs)
            .AsNoTracking()
            .ToListAsync(ct);

        var totalPermits = permits.Count;

        var byStatus = permits
            .GroupBy(p => p.Status.ToString())
            .ToDictionary(g => g.Key, g => g.Count());

        var byType = permits
            .GroupBy(p => p.PermitType.ToString())
            .ToDictionary(g => g.Key, g => g.Count());

        // Average processing days for completed permits
        var processingDaysValues = permits
            .Where(p => p.Status is PermitStatus.Approved or PermitStatus.Rejected or PermitStatus.Closed)
            .Select(p => p.ProcessingDays)
            .Where(d => d.HasValue)
            .Select(d => d!.Value)
            .ToList();

        double avgProcessingDays = processingDaysValues.Count > 0
            ? processingDaysValues.Average()
            : 0;

        // Automation rate = automated logs / total logs * 100
        var allLogs = permits.SelectMany(p => p.WorkflowLogs).ToList();
        var totalLogs = allLogs.Count;
        var automatedLogs = allLogs.Count(l => !string.IsNullOrEmpty(l.AutomatedBy));
        double automationRate = totalLogs > 0 ? (double)automatedLogs / totalLogs * 100 : 0;

        // Weekly volume for last 12 weeks
        var now = DateTime.UtcNow;
        var weeklyVolume = new List<WeeklyVolumeItem>();
        for (int i = 11; i >= 0; i--)
        {
            var weekStart = now.AddDays(-(i + 1) * 7).Date;
            var weekEnd = now.AddDays(-i * 7).Date;
            var count = permits.Count(p => p.SubmittedDate >= weekStart && p.SubmittedDate < weekEnd);
            weeklyVolume.Add(new WeeklyVolumeItem
            {
                Week = weekStart.ToString("yyyy-MM-dd"),
                Count = count
            });
        }

        return new SummaryReportResponse
        {
            TotalPermits = totalPermits,
            ByStatus = byStatus,
            ByType = byType,
            AvgProcessingDays = Math.Round(avgProcessingDays, 1),
            AutomationRate = Math.Round(automationRate, 1),
            WeeklyVolume = weeklyVolume
        };
    }

    /// <inheritdoc/>
    public async Task<List<RecentActivityResponse>> GetRecentActivityAsync(CancellationToken ct = default)
    {
        var logs = await _db.WorkflowLogs
            .Include(l => l.Permit)
            .OrderByDescending(l => l.Timestamp)
            .Take(20)
            .AsNoTracking()
            .ToListAsync(ct);

        return logs.Select(l => new RecentActivityResponse
        {
            LogId = l.Id,
            PermitId = l.PermitId,
            ApplicantName = l.Permit.ApplicantName,
            PermitType = l.Permit.PermitType.ToString(),
            Action = l.Action,
            Timestamp = l.Timestamp,
            AutomatedBy = l.AutomatedBy,
            Details = l.Details
        }).ToList();
    }
}
