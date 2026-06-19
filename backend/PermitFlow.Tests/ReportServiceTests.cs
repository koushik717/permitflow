using Microsoft.EntityFrameworkCore;
using Xunit;
using PermitFlow.Api.Data;
using PermitFlow.Api.Domain.Entities;
using PermitFlow.Api.Domain.Enums;
using PermitFlow.Api.Services;

namespace PermitFlow.Tests;

public class ReportServiceTests
{
    private static PermitFlowDbContext CreateInMemoryDb(string dbName)
    {
        var opts = new DbContextOptionsBuilder<PermitFlowDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new PermitFlowDbContext(opts);
    }

    // ── Test 3: Summary calculation with known data ─────────────────────────
    [Fact]
    public async Task GetSummary_CalculatesCorrectly()
    {
        await using var db = CreateInMemoryDb(nameof(GetSummary_CalculatesCorrectly));

        // Seed known data
        var now = DateTime.UtcNow;

        var approvedPermit = new PermitApplication
        {
            ApplicantName = "Alice",
            ApplicantEmail = "alice@test.com",
            PermitType = PermitType.Building,
            Status = PermitStatus.Approved,
            SubmittedDate = now.AddDays(-10),
            IsDeleted = false
        };
        approvedPermit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = "Application Submitted",
            Timestamp = now.AddDays(-10),
            AutomatedBy = null
        });
        approvedPermit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = "Permit Approved",
            Timestamp = now.AddDays(-5),
            AutomatedBy = "PowerAutomate"
        });

        var submittedPermit = new PermitApplication
        {
            ApplicantName = "Bob",
            ApplicantEmail = "bob@test.com",
            PermitType = PermitType.Grading,
            Status = PermitStatus.Submitted,
            SubmittedDate = now.AddDays(-3),
            IsDeleted = false
        };
        submittedPermit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = "Application Submitted",
            Timestamp = now.AddDays(-3),
            AutomatedBy = null
        });

        var rejectedPermit = new PermitApplication
        {
            ApplicantName = "Carol",
            ApplicantEmail = "carol@test.com",
            PermitType = PermitType.Building,
            Status = PermitStatus.Rejected,
            SubmittedDate = now.AddDays(-20),
            IsDeleted = false
        };
        rejectedPermit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = "Application Submitted",
            Timestamp = now.AddDays(-20),
            AutomatedBy = null
        });
        rejectedPermit.WorkflowLogs.Add(new WorkflowLog
        {
            Action = "Permit Rejected",
            Timestamp = now.AddDays(-15),
            AutomatedBy = null
        });

        db.Permits.AddRange(approvedPermit, submittedPermit, rejectedPermit);
        await db.SaveChangesAsync();

        var service = new ReportService(db);
        var summary = await service.GetSummaryAsync();

        // 3 total permits
        Assert.Equal(3, summary.TotalPermits);

        // Status breakdown
        Assert.Equal(1, summary.ByStatus[PermitStatus.Approved.ToString()]);
        Assert.Equal(1, summary.ByStatus[PermitStatus.Submitted.ToString()]);
        Assert.Equal(1, summary.ByStatus[PermitStatus.Rejected.ToString()]);

        // Type breakdown
        Assert.Equal(2, summary.ByType[PermitType.Building.ToString()]);
        Assert.Equal(1, summary.ByType[PermitType.Grading.ToString()]);

        // Automation rate: 1 automated out of 5 total logs = 20%
        Assert.Equal(20.0, summary.AutomationRate);

        // AvgProcessingDays > 0 (approved took ~5 days, rejected ~5 days)
        Assert.True(summary.AvgProcessingDays > 0);

        // 12 weekly volume entries
        Assert.Equal(12, summary.WeeklyVolume.Count);
    }
}
