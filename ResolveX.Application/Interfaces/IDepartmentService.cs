using ResolveX.Application.DTOs.Departments;

namespace ResolveX.Application.Interfaces;

public interface IDepartmentService
{
    Task<IReadOnlyList<DepartmentDto>> GetAllAsync(bool includeInactive);
    Task<DepartmentDto> GetByIdAsync(int id);
    Task<DepartmentDto> CreateAsync(CreateDepartmentDto request);
    Task<DepartmentDto> UpdateAsync(int id, UpdateDepartmentDto request);
    Task DeleteAsync(int id);
}