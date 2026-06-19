namespace PermitFlow.Api.Models.Requests;

/// <summary>Request body for creating or updating a department asset.</summary>
public class CreateAssetRequest
{
    /// <summary>Name of the asset.</summary>
    public string AssetName { get; set; } = string.Empty;

    /// <summary>Category: Vehicle, Equipment, Software, or Facility.</summary>
    public string Category { get; set; } = string.Empty;

    /// <summary>Person or department the asset is assigned to.</summary>
    public string? AssignedTo { get; set; }

    /// <summary>Current status: Active, InMaintenance, or Retired.</summary>
    public string Status { get; set; } = "Active";
}
