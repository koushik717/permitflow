using PermitFlow.Api.Domain.Enums;

namespace PermitFlow.Api.Models.Requests;

/// <summary>Request body for creating a new permit application.</summary>
public class CreatePermitRequest
{
    /// <summary>Full name of the applicant.</summary>
    public string ApplicantName { get; set; } = string.Empty;

    /// <summary>Email address of the applicant.</summary>
    public string ApplicantEmail { get; set; } = string.Empty;

    /// <summary>Type of permit being applied for.</summary>
    public PermitType PermitType { get; set; }

    /// <summary>Optional notes from the applicant.</summary>
    public string? Notes { get; set; }

    /// <summary>Desired estimated completion date.</summary>
    public DateTime? EstimatedCompletionDate { get; set; }
}
