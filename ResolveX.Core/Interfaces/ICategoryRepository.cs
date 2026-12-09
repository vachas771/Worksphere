using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface ICategoryRepository
{
    Task<List<Category>> GetAllAsync(int? departmentId, bool includeInactive);
    Task<Category?> GetByIdAsync(int id);
    Task<bool> NameExistsInDepartmentAsync(string name, int departmentId, int? excludeId = null);
    Task<bool> IsInUseAsync(int categoryId);
    Task AddAsync(Category category);
    Task UpdateAsync(Category category);
    Task DeleteAsync(Category category);
}