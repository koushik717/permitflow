namespace PermitFlow.Api.Models.Responses;

/// <summary>Department asset response DTO.</summary>
public class AssetResponse
{
    public int Id { get; set; }
    public string AssetName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? AssignedTo { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime LastUpdated { get; set; }
}
