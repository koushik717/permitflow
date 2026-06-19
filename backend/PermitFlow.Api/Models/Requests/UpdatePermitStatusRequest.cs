using PermitFlow.Api.Domain.Enums;

namespace PermitFlow.Api.Models.Requests;

/// <summary>Request body for updating a permit's status.</summary>
public class UpdatePermitStatusRequest
{
    /// <summary>New status to set on the permit.</summary>
    public PermitStatus Status { get; set; }

    /// <summary>Optional reviewer to assign.</summary>
    public string? AssignedReviewer { get; set; }

    /// <summary>Optional notes to add.</summary>
    public string? Notes { get; set; }

    /// <summary>Optional updated estimated completion date.</summary>
    public DateTime? EstimatedCompletionDate { get; set; }
}
