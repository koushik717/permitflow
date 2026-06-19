using Microsoft.EntityFrameworkCore;
using PermitFlow.Api.Domain.Entities;

namespace PermitFlow.Api.Data;

/// <summary>EF Core database context for PermitFlow.</summary>
public class PermitFlowDbContext : DbContext
{
    public PermitFlowDbContext(DbContextOptions<PermitFlowDbContext> options) : base(options) { }

    public DbSet<PermitApplication> Permits => Set<PermitApplication>();
    public DbSet<PermitDocument> PermitDocuments => Set<PermitDocument>();
    public DbSet<WorkflowLog> WorkflowLogs => Set<WorkflowLog>();
    public DbSet<DepartmentAsset> Assets => Set<DepartmentAsset>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<PermitApplication>(e =>
        {
            e.HasKey(p => p.Id);
            e.Property(p => p.ApplicantName).IsRequired().HasMaxLength(200);
            e.Property(p => p.ApplicantEmail).IsRequired().HasMaxLength(300);
            e.Property(p => p.AssignedReviewer).HasMaxLength(200);
            e.Property(p => p.Notes).HasMaxLength(2000);
            e.HasQueryFilter(p => !p.IsDeleted);
            e.Ignore(p => p.ProcessingDays);

            e.HasMany(p => p.Documents)
             .WithOne(d => d.Permit)
             .HasForeignKey(d => d.PermitId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasMany(p => p.WorkflowLogs)
             .WithOne(l => l.Permit)
             .HasForeignKey(l => l.PermitId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PermitDocument>(e =>
        {
            e.HasKey(d => d.Id);
            e.Property(d => d.DocumentType).IsRequired().HasMaxLength(200);
            e.Property(d => d.FilePath).HasMaxLength(500);
        });

        modelBuilder.Entity<WorkflowLog>(e =>
        {
            e.HasKey(l => l.Id);
            e.Property(l => l.Action).IsRequired().HasMaxLength(200);
            e.Property(l => l.AutomatedBy).HasMaxLength(100);
            e.Property(l => l.Details).HasMaxLength(1000);
        });

        modelBuilder.Entity<DepartmentAsset>(e =>
        {
            e.HasKey(a => a.Id);
            e.Property(a => a.AssetName).IsRequired().HasMaxLength(300);
            e.Property(a => a.Category).IsRequired().HasMaxLength(100);
            e.Property(a => a.AssignedTo).HasMaxLength(200);
            e.Property(a => a.Status).IsRequired().HasMaxLength(50);
        });
    }
}
