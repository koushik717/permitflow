using Microsoft.AspNetCore.Mvc;
using Xunit;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using PermitFlow.Api.Controllers;
using PermitFlow.Api.Domain.Enums;
using PermitFlow.Api.Models.Requests;
using PermitFlow.Api.Models.Responses;
using PermitFlow.Api.Services.Interfaces;

namespace PermitFlow.Tests;

public class PermitsControllerTests
{
    // ── Test 4: POST /api/permits returns 201 with location header ──────────
    [Fact]
    public async Task CreatePermit_Returns201_WithLocationHeader()
    {
        var mockService = new Mock<IPermitService>();

        var expectedResponse = new PermitResponse
        {
            Id = 42,
            ApplicantName = "Test User",
            ApplicantEmail = "test@example.com",
            PermitType = PermitType.Building.ToString(),
            Status = PermitStatus.Submitted.ToString(),
            SubmittedDate = DateTime.UtcNow,
            WorkflowLogs = new List<WorkflowLogResponse>
            {
                new() { Id = 1, Action = "Application Submitted", Timestamp = DateTime.UtcNow }
            }
        };

        mockService
            .Setup(s => s.CreatePermitAsync(It.IsAny<CreatePermitRequest>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(expectedResponse);

        var controller = new PermitsController(mockService.Object, NullLogger<PermitsController>.Instance);

        // Set up UrlHelper so CreatedAtAction works
        var httpContext = new Microsoft.AspNetCore.Http.DefaultHttpContext();
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = httpContext
        };

        var request = new CreatePermitRequest
        {
            ApplicantName = "Test User",
            ApplicantEmail = "test@example.com",
            PermitType = PermitType.Building
        };

        var result = await controller.CreatePermit(request);

        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        Assert.Equal(StatusCodes.Status201Created, createdResult.StatusCode);

        var body = Assert.IsType<PermitResponse>(createdResult.Value);
        Assert.Equal(42, body.Id);
        Assert.Equal("Test User", body.ApplicantName);
        Assert.Equal(PermitStatus.Submitted.ToString(), body.Status);

        // Verify action name and route values
        Assert.Equal(nameof(PermitsController.GetPermit), createdResult.ActionName);
        Assert.NotNull(createdResult.RouteValues);
        Assert.Equal(42, createdResult.RouteValues["id"]);

        mockService.Verify(s => s.CreatePermitAsync(
            It.Is<CreatePermitRequest>(r =>
                r.ApplicantName == "Test User" &&
                r.ApplicantEmail == "test@example.com" &&
                r.PermitType == PermitType.Building),
            It.IsAny<CancellationToken>()), Times.Once);
    }
}

// Expose StatusCodes for the test project
file static class StatusCodes
{
    public const int Status201Created = 201;
}
