namespace ResolveX.Application.DTOs.Dashboard;

public class StaffWorkloadDto
{
    public string UserId { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public int OpenTickets { get; set; }
    public int OverdueTickets { get; set; }
}