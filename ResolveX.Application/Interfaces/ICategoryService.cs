using ResolveX.Application.DTOs.Categories;

namespace ResolveX.Application.Interfaces;

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryDto>> GetAllAsync(int? departmentId, bool includeInactive);
    Task<CategoryDto> GetByIdAsync(int id);
    Task<CategoryDto> CreateAsync(CreateCategoryDto request);
    Task<CategoryDto> UpdateAsync(int id, UpdateCategoryDto request);
    Task DeleteAsync(int id);
}