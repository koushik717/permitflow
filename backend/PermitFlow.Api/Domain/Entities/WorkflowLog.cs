namespace PermitFlow.Api.Domain.Entities;

/// <summary>An audit log entry for a permit workflow action.</summary>
public class WorkflowLog
{
    public int Id { get; set; }

    public int PermitId { get; set; }

    public string Action { get; set; } = string.Empty;

    public DateTime Timestamp { get; set; }

    /// <summary>"PowerAutomate", "AIAgent", or null for manual actions.</summary>
    public string? AutomatedBy { get; set; }

    public string? Details { get; set; }

    public PermitApplication Permit { get; set; } = null!;
}
