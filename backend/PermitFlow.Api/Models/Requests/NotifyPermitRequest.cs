namespace PermitFlow.Api.Models.Requests;

/// <summary>Request body sent by Power Automate to confirm automation ran.</summary>
public class NotifyPermitRequest
{
    /// <summary>Action description from Power Automate.</summary>
    public string Action { get; set; } = string.Empty;

    /// <summary>Optional details payload from the automation.</summary>
    public string? Details { get; set; }
}
