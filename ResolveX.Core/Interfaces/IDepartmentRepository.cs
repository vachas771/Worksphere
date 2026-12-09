using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface IDepartmentRepository
{
    Task<List<Department>> GetAllAsync(bool includeInactive);
    Task<Department?> GetByIdAsync(int id);
    Task<bool> NameExistsAsync(string name, int? excludeId = null);
    Task<bool> HasActiveCategoriesAsync(int departmentId);
    Task<bool> IsInUseAsync(int departmentId);
    Task AddAsync(Department department);
    Task UpdateAsync(Department department);
    Task DeleteAsync(Department department);
}