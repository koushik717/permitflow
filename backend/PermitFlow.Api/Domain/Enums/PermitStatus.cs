namespace PermitFlow.Api.Domain.Enums;

/// <summary>Lifecycle status of a permit application.</summary>
public enum PermitStatus
{
    Submitted = 0,
    UnderReview = 1,
    DocumentsMissing = 2,
    Approved = 3,
    Rejected = 4,
    Closed = 5
}
