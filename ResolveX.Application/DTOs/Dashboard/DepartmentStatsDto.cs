namespace ResolveX.Application.DTOs.Dashboard;

public class DepartmentStatsDto
{
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public int TotalTickets { get; set; }
    public int OpenTickets { get; set; }
    public int ResolvedTickets { get; set; }
    public int OverdueTickets { get; set; }
    public int SlaBreachedTickets { get; set; }
    public double? AverageResolutionHours { get; set; }
}