using ResolveX.Application.DTOs.Departments;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class DepartmentService : IDepartmentService
{
    private readonly IDepartmentRepository _departments;

    public DepartmentService(IDepartmentRepository departments)
    {
        _departments = departments;
    }

    public async Task<IReadOnlyList<DepartmentDto>> GetAllAsync(bool includeInactive)
    {
        var items = await _departments.GetAllAsync(includeInactive);
        return items.Select(ToDto).ToList();
    }

    public async Task<DepartmentDto> GetByIdAsync(int id)
    {
        var department = await _departments.GetByIdAsync(id)
            ?? throw new NotFoundException($"Department with id {id} was not found.");

        return ToDto(department);
    }

    public async Task<DepartmentDto> CreateAsync(CreateDepartmentDto request)
    {
        var name = request.Name.Trim();

        if (await _departments.NameExistsAsync(name))
        {
            throw new ConflictException($"A department named '{name}' already exists.");
        }

        var department = new Department
        {
            Name = name,
            Description = request.Description?.Trim(),
            IsSupportDepartment = request.IsSupportDepartment,
            IsActive = true
        };

        await _departments.AddAsync(department);

        return ToDto(department);
    }

    public async Task<DepartmentDto> UpdateAsync(int id, UpdateDepartmentDto request)
    {
        var department = await _departments.GetByIdAsync(id)
            ?? throw new NotFoundException($"Department with id {id} was not found.");

        var name = request.Name.Trim();

        if (await _departments.NameExistsAsync(name, excludeId: id))
        {
            throw new ConflictException($"A department named '{name}' already exists.");
        }

        // Deactivating a department, or removing its "support" status, would orphan its categories.
        var losesRouting =
            (department.IsActive && !request.IsActive) ||
            (department.IsSupportDepartment && !request.IsSupportDepartment);

        if (losesRouting && await _departments.HasActiveCategoriesAsync(id))
        {
            throw new ConflictException(
                "This department still has active categories. Deactivate or move them first.");
        }

        department.Name = name;
        department.Description = request.Description?.Trim();
        department.IsSupportDepartment = request.IsSupportDepartment;
        department.IsActive = request.IsActive;

        await _departments.UpdateAsync(department);

        return ToDto(department);
    }

    public async Task DeleteAsync(int id)
    {
        var department = await _departments.GetByIdAsync(id)
            ?? throw new NotFoundException($"Department with id {id} was not found.");

        if (await _departments.IsInUseAsync(id))
        {
            throw new ConflictException(
                "This department is in use (users, categories or tickets refer to it). Deactivate it instead.");
        }

        await _departments.DeleteAsync(department);
    }

    private static DepartmentDto ToDto(Department d) => new()
    {
        Id = d.Id,
        Name = d.Name,
        Description = d.Description,
        IsSupportDepartment = d.IsSupportDepartment,
        IsActive = d.IsActive,
        CreatedAt = d.CreatedAt
    };
}