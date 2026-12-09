using ResolveX.Application.DTOs.Categories;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly ICategoryRepository _categories;
    private readonly IDepartmentRepository _departments;

    public CategoryService(ICategoryRepository categories, IDepartmentRepository departments)
    {
        _categories = categories;
        _departments = departments;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync(int? departmentId, bool includeInactive)
    {
        var items = await _categories.GetAllAsync(departmentId, includeInactive);
        return items.Select(ToDto).ToList();
    }

    public async Task<CategoryDto> GetByIdAsync(int id)
    {
        var category = await _categories.GetByIdAsync(id)
            ?? throw new NotFoundException($"Category with id {id} was not found.");

        return ToDto(category);
    }

    public async Task<CategoryDto> CreateAsync(CreateCategoryDto request)
    {
        var department = await GetValidSupportDepartmentAsync(request.DepartmentId);
        var name = request.Name.Trim();

        if (await _categories.NameExistsInDepartmentAsync(name, department.Id))
        {
            throw new ConflictException(
                $"The department '{department.Name}' already has a category named '{name}'.");
        }

        var category = new Category
        {
            Name = name,
            Description = request.Description?.Trim(),
            DepartmentId = department.Id,
            Department = department,
            IsActive = true
        };

        await _categories.AddAsync(category);

        return ToDto(category);
    }

    public async Task<CategoryDto> UpdateAsync(int id, UpdateCategoryDto request)
    {
        var category = await _categories.GetByIdAsync(id)
            ?? throw new NotFoundException($"Category with id {id} was not found.");

        // An inactive category may stay where it is without re-checking its department.
        var department = (request.DepartmentId != category.DepartmentId || request.IsActive)
            ? await GetValidSupportDepartmentAsync(request.DepartmentId)
            : category.Department;

        var name = request.Name.Trim();

        if (await _categories.NameExistsInDepartmentAsync(name, department.Id, excludeId: id))
        {
            throw new ConflictException(
                $"The department '{department.Name}' already has a category named '{name}'.");
        }

        category.Name = name;
        category.Description = request.Description?.Trim();
        category.DepartmentId = department.Id;
        category.Department = department;
        category.IsActive = request.IsActive;

        await _categories.UpdateAsync(category);

        return ToDto(category);
    }

    public async Task DeleteAsync(int id)
    {
        var category = await _categories.GetByIdAsync(id)
            ?? throw new NotFoundException($"Category with id {id} was not found.");

        if (await _categories.IsInUseAsync(id))
        {
            throw new ConflictException(
                "Tickets already use this category. Deactivate it instead of deleting it.");
        }

        await _categories.DeleteAsync(category);
    }

    /// <summary>A category must route to an active support department.</summary>
    private async Task<Department> GetValidSupportDepartmentAsync(int departmentId)
    {
        var department = await _departments.GetByIdAsync(departmentId)
            ?? throw new BadRequestException("The selected department does not exist.");

        if (!department.IsActive || !department.IsSupportDepartment)
        {
            throw new BadRequestException(
                "Categories can only belong to an active support department (such as IT Support, HR or Administration).");
        }

        return department;
    }

    private static CategoryDto ToDto(Category c) => new()
    {
        Id = c.Id,
        Name = c.Name,
        Description = c.Description,
        DepartmentId = c.DepartmentId,
        DepartmentName = c.Department.Name,
        IsActive = c.IsActive
    };
}