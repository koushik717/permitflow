using PermitFlow.Api.Domain.Enums;

namespace PermitFlow.Api.Models.Responses;

/// <summary>Full permit response including documents and workflow logs.</summary>
public class PermitResponse
{
    public int Id { get; set; }
    public string ApplicantName { get; set; } = string.Empty;
    public string ApplicantEmail { get; set; } = string.Empty;
    public string PermitType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime SubmittedDate { get; set; }
    public string? AssignedReviewer { get; set; }
    public string? Notes { get; set; }
    public DateTime? EstimatedCompletionDate { get; set; }
    public int? ProcessingDays { get; set; }
    public List<PermitDocumentResponse> Documents { get; set; } = new();
    public List<WorkflowLogResponse> WorkflowLogs { get; set; } = new();
}

/// <summary>Lightweight permit summary used in paginated lists.</summary>
public class PermitSummaryResponse
{
    public int Id { get; set; }
    public string ApplicantName { get; set; } = string.Empty;
    public string ApplicantEmail { get; set; } = string.Empty;
    public string PermitType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime SubmittedDate { get; set; }
    public string? AssignedReviewer { get; set; }
    public int? ProcessingDays { get; set; }
    public int DocumentCount { get; set; }
}

/// <summary>Document response DTO.</summary>
public class PermitDocumentResponse
{
    public int Id { get; set; }
    public string DocumentType { get; set; } = string.Empty;
    public bool Uploaded { get; set; }
    public string? FilePath { get; set; }
    public DateTime? UploadedAt { get; set; }
}

/// <summary>Workflow log response DTO.</summary>
public class WorkflowLogResponse
{
    public int Id { get; set; }
    public string Action { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string? AutomatedBy { get; set; }
    public string? Details { get; set; }
}

/// <summary>Paginated list wrapper.</summary>
public class PagedResponse<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
}
