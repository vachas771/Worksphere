using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class DepartmentRepository : IDepartmentRepository
{
    private readonly ApplicationDbContext _context;

    public DepartmentRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<Department>> GetAllAsync(bool includeInactive)
    {
        var query = _context.Departments.AsNoTracking();

        if (!includeInactive)
        {
            query = query.Where(d => d.IsActive);
        }

        return await query.OrderBy(d => d.Name).ToListAsync();
    }

    public async Task<Department?> GetByIdAsync(int id)
    {
        return await _context.Departments.FirstOrDefaultAsync(d => d.Id == id);
    }

    public async Task<bool> NameExistsAsync(string name, int? excludeId = null)
    {
        return await _context.Departments
            .AnyAsync(d => d.Name == name && (excludeId == null || d.Id != excludeId));
    }

    public async Task<bool> HasActiveCategoriesAsync(int departmentId)
    {
        return await _context.Categories
            .AnyAsync(c => c.DepartmentId == departmentId && c.IsActive);
    }

    public async Task<bool> IsInUseAsync(int departmentId)
    {
        return await _context.Users.AnyAsync(u => u.DepartmentId == departmentId)
            || await _context.Categories.AnyAsync(c => c.DepartmentId == departmentId)
            || await _context.Tickets.AnyAsync(t => t.DepartmentId == departmentId);
    }

    public async Task AddAsync(Department department)
    {
        _context.Departments.Add(department);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Department department)
    {
        // The entity is already tracked (loaded by GetByIdAsync), so saving is enough.
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Department department)
    {
        _context.Departments.Remove(department);
        await _context.SaveChangesAsync();
    }
}