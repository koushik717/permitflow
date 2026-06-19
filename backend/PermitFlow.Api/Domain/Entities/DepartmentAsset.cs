namespace PermitFlow.Api.Domain.Entities;

/// <summary>A department asset such as a vehicle, equipment, software license, or facility.</summary>
public class DepartmentAsset
{
    public int Id { get; set; }

    public string AssetName { get; set; } = string.Empty;

    /// <summary>"Vehicle", "Equipment", "Software", "Facility"</summary>
    public string Category { get; set; } = string.Empty;

    public string? AssignedTo { get; set; }

    /// <summary>"Active", "InMaintenance", "Retired"</summary>
    public string Status { get; set; } = "Active";

    public DateTime LastUpdated { get; set; }
}
