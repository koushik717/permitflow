using PermitFlow.Api.Domain.Enums;

namespace PermitFlow.Api.Domain.Entities;

/// <summary>Represents a permit application submitted by an applicant.</summary>
public class PermitApplication
{
    public int Id { get; set; }

    public string ApplicantName { get; set; } = string.Empty;

    public string ApplicantEmail { get; set; } = string.Empty;

    public PermitType PermitType { get; set; }

    public PermitStatus Status { get; set; }

    public DateTime SubmittedDate { get; set; }

    public string? AssignedReviewer { get; set; }

    public string? Notes { get; set; }

    public DateTime? EstimatedCompletionDate { get; set; }

    public bool IsDeleted { get; set; }

    /// <summary>Computed: number of days from submission to approval/rejection/closure, null if still open.</summary>
    public int? ProcessingDays
    {
        get
        {
            if (Status == PermitStatus.Approved || Status == PermitStatus.Rejected || Status == PermitStatus.Closed)
            {
                var lastLog = WorkflowLogs
                    .OrderByDescending(l => l.Timestamp)
                    .FirstOrDefault();
                if (lastLog != null)
                    return (int)(lastLog.Timestamp - SubmittedDate).TotalDays;
            }
            return null;
        }
    }

    public ICollection<PermitDocument> Documents { get; set; } = new List<PermitDocument>();
    public ICollection<WorkflowLog> WorkflowLogs { get; set; } = new List<WorkflowLog>();
}
