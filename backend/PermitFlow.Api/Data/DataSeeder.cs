using Bogus;
using Microsoft.EntityFrameworkCore;
using PermitFlow.Api.Domain.Entities;
using PermitFlow.Api.Domain.Enums;

namespace PermitFlow.Api.Data;

/// <summary>Seeds the database with realistic test data using the Bogus library.</summary>
public static class DataSeeder
{
    private static readonly string[] DocumentTypes =
    [
        "Site Plan", "Floor Plan", "Structural Drawings", "Environmental Impact Report",
        "Traffic Study", "Fire Safety Plan", "Electrical Diagram", "Plumbing Diagram",
        "Geotechnical Report", "Insurance Certificate", "Contractor License", "Owner Affidavit"
    ];

    private static readonly string[] Reviewers =
    [
        "Alice Johnson", "Bob Martinez", "Carol Lee", "David Park",
        "Emily Chen", "Frank Rivera", "Grace Thompson", "Henry Wilson"
    ];

    private static readonly string[] AutomationSources = ["PowerAutomate", "AIAgent", null!];

    public static async Task SeedAsync(PermitFlowDbContext context, ILogger logger)
    {
        if (await context.Permits.IgnoreQueryFilters().AnyAsync())
        {
            logger.LogInformation("Database already seeded — skipping.");
            return;
        }

        logger.LogInformation("Seeding database with 150 permit records...");

        Randomizer.Seed = new Random(42);

        var fakePerson = new Faker();

        // Status distribution: 40% Approved, 20% UnderReview, 15% Submitted,
        //                       10% DocumentsMissing, 10% Rejected, 5% Closed
        var statusWeights = new (PermitStatus Status, int Weight)[]
        {
            (PermitStatus.Approved, 40),
            (PermitStatus.UnderReview, 20),
            (PermitStatus.Submitted, 15),
            (PermitStatus.DocumentsMissing, 10),
            (PermitStatus.Rejected, 10),
            (PermitStatus.Closed, 5)
        };

        var permits = new List<PermitApplication>();
        var documents = new List<PermitDocument>();
        var logs = new List<WorkflowLog>();

        for (int i = 0; i < 150; i++)
        {
            var status = WeightedRandom(statusWeights, fakePerson.Random);
            var permitType = fakePerson.PickRandom<PermitType>();
            var submittedDate = fakePerson.Date.Past(2);
            var reviewer = fakePerson.PickRandom(Reviewers);

            var permit = new PermitApplication
            {
                ApplicantName = fakePerson.Name.FullName(),
                ApplicantEmail = fakePerson.Internet.Email(),
                PermitType = permitType,
                Status = status,
                SubmittedDate = submittedDate,
                AssignedReviewer = status != PermitStatus.Submitted ? reviewer : null,
                Notes = fakePerson.Random.Bool(0.4f) ? fakePerson.Lorem.Sentence() : null,
                EstimatedCompletionDate = status == PermitStatus.UnderReview || status == PermitStatus.DocumentsMissing
                    ? submittedDate.AddDays(fakePerson.Random.Int(14, 60))
                    : null,
                IsDeleted = false
            };

            permits.Add(permit);

            // 1-5 documents per permit
            int docCount = fakePerson.Random.Int(1, 5);
            var selectedDocTypes = fakePerson.PickRandom(DocumentTypes, docCount).Distinct().ToList();
            foreach (var docType in selectedDocTypes)
            {
                bool uploaded = fakePerson.Random.Bool(0.7f);
                documents.Add(new PermitDocument
                {
                    Permit = permit,
                    DocumentType = docType,
                    Uploaded = uploaded,
                    FilePath = uploaded ? $"/uploads/permits/{Guid.NewGuid():N}.pdf" : null,
                    UploadedAt = uploaded ? submittedDate.AddDays(fakePerson.Random.Int(0, 5)) : null
                });
            }

            // Workflow logs for each status
            var currentLogs = BuildWorkflowLogs(permit, submittedDate, fakePerson);
            foreach (var log in currentLogs)
            {
                log.Permit = permit;
                logs.Add(log);
            }
        }

        // Seed some department assets
        var assetCategories = new[] { "Vehicle", "Equipment", "Software", "Facility" };
        var assetStatuses = new[] { "Active", "InMaintenance", "Retired" };
        var assetFaker = new Faker<DepartmentAsset>()
            .RuleFor(a => a.AssetName, f => f.Commerce.ProductName())
            .RuleFor(a => a.Category, f => f.PickRandom(assetCategories))
            .RuleFor(a => a.AssignedTo, f => f.Random.Bool(0.6f) ? f.Name.FullName() : null)
            .RuleFor(a => a.Status, f => f.PickRandom(assetStatuses))
            .RuleFor(a => a.LastUpdated, f => f.Date.Past(1));

        var assets = assetFaker.Generate(40);

        await context.Permits.AddRangeAsync(permits);
        await context.Assets.AddRangeAsync(assets);
        await context.SaveChangesAsync();

        logger.LogInformation("Seeding complete: {PermitCount} permits, {AssetCount} assets created.",
            permits.Count, assets.Count);
    }

    private static List<WorkflowLog> BuildWorkflowLogs(
        PermitApplication permit, DateTime submittedDate, Faker faker)
    {
        var logs = new List<WorkflowLog>();
        var ts = submittedDate;

        // Always start with Submitted log
        logs.Add(new WorkflowLog
        {
            Action = "Application Submitted",
            Timestamp = ts,
            AutomatedBy = null,
            Details = $"Permit application submitted by {permit.ApplicantName}."
        });

        if (permit.Status == PermitStatus.Submitted)
            return logs;

        ts = ts.AddDays(faker.Random.Int(1, 3));
        var automatedBy = faker.Random.Bool(0.5f) ? faker.PickRandom("PowerAutomate", "AIAgent") : null;
        logs.Add(new WorkflowLog
        {
            Action = "Review Initiated",
            Timestamp = ts,
            AutomatedBy = automatedBy,
            Details = $"Assigned to reviewer {permit.AssignedReviewer}."
        });

        if (permit.Status == PermitStatus.UnderReview)
            return logs;

        ts = ts.AddDays(faker.Random.Int(2, 7));

        if (permit.Status == PermitStatus.DocumentsMissing)
        {
            logs.Add(new WorkflowLog
            {
                Action = "Documents Requested",
                Timestamp = ts,
                AutomatedBy = faker.Random.Bool(0.6f) ? "PowerAutomate" : null,
                Details = "Applicant notified to submit missing documents."
            });
            return logs;
        }

        if (permit.Status == PermitStatus.Approved)
        {
            logs.Add(new WorkflowLog
            {
                Action = "Permit Approved",
                Timestamp = ts,
                AutomatedBy = faker.Random.Bool(0.3f) ? "AIAgent" : null,
                Details = "Permit approved after satisfactory review."
            });
            return logs;
        }

        if (permit.Status == PermitStatus.Rejected)
        {
            logs.Add(new WorkflowLog
            {
                Action = "Permit Rejected",
                Timestamp = ts,
                AutomatedBy = null,
                Details = "Application rejected due to non-compliance."
            });
            return logs;
        }

        if (permit.Status == PermitStatus.Closed)
        {
            logs.Add(new WorkflowLog
            {
                Action = "Permit Approved",
                Timestamp = ts,
                AutomatedBy = faker.Random.Bool(0.3f) ? "AIAgent" : null,
                Details = "Permit approved after satisfactory review."
            });
            ts = ts.AddDays(faker.Random.Int(30, 90));
            logs.Add(new WorkflowLog
            {
                Action = "Permit Closed",
                Timestamp = ts,
                AutomatedBy = faker.Random.Bool(0.4f) ? "PowerAutomate" : null,
                Details = "Permit work completed and permit officially closed."
            });
            return logs;
        }

        return logs;
    }

    private static TValue WeightedRandom<TValue>(
        (TValue Value, int Weight)[] items, Randomizer random)
    {
        int total = items.Sum(x => x.Weight);
        int roll = random.Int(0, total - 1);
        int cumulative = 0;
        foreach (var (value, weight) in items)
        {
            cumulative += weight;
            if (roll < cumulative) return value;
        }
        return items[^1].Value;
    }
}
