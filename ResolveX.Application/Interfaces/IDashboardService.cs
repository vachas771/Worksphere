using ResolveX.Application.DTOs.Dashboard;

namespace ResolveX.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync(DashboardQueryDto query);
    Task<IReadOnlyList<DepartmentStatsDto>> GetDepartmentStatsAsync(DashboardQueryDto query);
    Task<IReadOnlyList<TrendPointDto>> GetTrendAsync(DashboardQueryDto query);
    Task<SlaComplianceDto> GetSlaComplianceAsync(DashboardQueryDto query);
    Task<IReadOnlyList<StaffWorkloadDto>> GetWorkloadAsync(DashboardQueryDto query);
}