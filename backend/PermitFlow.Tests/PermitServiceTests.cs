using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using PermitFlow.Api.Data;
using PermitFlow.Api.Domain.Enums;
using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Services;

namespace PermitFlow.Tests;

public class PermitServiceTests
{
    private static PermitFlowDbContext CreateInMemoryDb(string dbName)
    {
        var opts = new DbContextOptionsBuilder<PermitFlowDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new PermitFlowDbContext(opts);
    }

    private static PermitService CreateService(PermitFlowDbContext db, IConfiguration? config = null)
    {
        var mockFactory = new Mock<IHttpClientFactory>();
        var mockClient = new Mock<System.Net.Http.HttpClient>();

        config ??= new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["PowerAutomate:WebhookUrl"] = ""
            })
            .Build();

        return new PermitService(db, mockFactory.Object, config, NullLogger<PermitService>.Instance);
    }

    // ── Test 1: CreatePermit returns correct entity ─────────────────────────
    [Fact]
    public async Task CreatePermit_ReturnsCorrectEntity()
    {
        await using var db = CreateInMemoryDb(nameof(CreatePermit_ReturnsCorrectEntity));
        var service = CreateService(db);

        var request = new CreatePermitRequest
        {
            ApplicantName = "Jane Doe",
            ApplicantEmail = "jane.doe@example.com",
            PermitType = PermitType.Building,
            Notes = "New commercial building"
        };

        var result = await service.CreatePermitAsync(request);

        Assert.NotNull(result);
        Assert.Equal("Jane Doe", result.ApplicantName);
        Assert.Equal("jane.doe@example.com", result.ApplicantEmail);
        Assert.Equal(PermitType.Building.ToString(), result.PermitType);
        Assert.Equal(PermitStatus.Submitted.ToString(), result.Status);
        Assert.Equal("New commercial building", result.Notes);
        Assert.True(result.Id > 0);
        // Initial WorkflowLog should be created
        Assert.Single(result.WorkflowLogs);
        Assert.Equal("Application Submitted", result.WorkflowLogs[0].Action);
        Assert.Null(result.WorkflowLogs[0].AutomatedBy);
    }

    // ── Test 2: UpdateStatus writes WorkflowLog correctly ──────────────────
    [Fact]
    public async Task UpdateStatus_WritesWorkflowLogCorrectly()
    {
        await using var db = CreateInMemoryDb(nameof(UpdateStatus_WritesWorkflowLogCorrectly));
        var service = CreateService(db);

        // Create a permit first
        var created = await service.CreatePermitAsync(new CreatePermitRequest
        {
            ApplicantName = "John Smith",
            ApplicantEmail = "john@example.com",
            PermitType = PermitType.FireSafety
        });

        var updateRequest = new UpdatePermitStatusRequest
        {
            Status = PermitStatus.UnderReview,
            AssignedReviewer = "Alice Johnson",
            Notes = "Documents verified, review started."
        };

        var updated = await service.UpdateStatusAsync(created.Id, updateRequest);

        Assert.NotNull(updated);
        Assert.Equal(PermitStatus.UnderReview.ToString(), updated.Status);
        Assert.Equal("Alice Johnson", updated.AssignedReviewer);

        // Should have 2 logs: initial + status update
        Assert.Equal(2, updated.WorkflowLogs.Count);

        var statusLog = updated.WorkflowLogs.OrderBy(l => l.Timestamp).Last();
        Assert.Contains("UnderReview", statusLog.Action);
        Assert.Null(statusLog.AutomatedBy);
    }
}
