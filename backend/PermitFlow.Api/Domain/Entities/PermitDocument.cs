namespace PermitFlow.Api.Domain.Entities;

/// <summary>A document associated with a permit application.</summary>
public class PermitDocument
{
    public int Id { get; set; }

    public int PermitId { get; set; }

    public string DocumentType { get; set; } = string.Empty;

    public bool Uploaded { get; set; }

    public string? FilePath { get; set; }

    public DateTime? UploadedAt { get; set; }

    public PermitApplication Permit { get; set; } = null!;
}
