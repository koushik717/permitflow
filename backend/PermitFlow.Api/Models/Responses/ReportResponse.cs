namespace PermitFlow.Api.Models.Responses;

/// <summary>Summary report for the reports dashboard.</summary>
public class SummaryReportResponse
{
    public int TotalPermits { get; set; }
    public Dictionary<string, int> ByStatus { get; set; } = new();
    public Dictionary<string, int> ByType { get; set; } = new();
    public double AvgProcessingDays { get; set; }
    public double AutomationRate { get; set; }
    public List<WeeklyVolumeItem> WeeklyVolume { get; set; } = new();
}

/// <summary>Weekly permit submission count item.</summary>
public class WeeklyVolumeItem
{
    public string Week { get; set; } = string.Empty;
    public int Count { get; set; }
}

/// <summary>Recent activity log item with associated permit info.</summary>
public class RecentActivityResponse
{
    public int LogId { get; set; }
    public int PermitId { get; set; }
    public string ApplicantName { get; set; } = string.Empty;
    public string PermitType { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string? AutomatedBy { get; set; }
    public string? Details { get; set; }
}
