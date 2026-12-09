using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class CategoryRepository : ICategoryRepository
{
    private readonly ApplicationDbContext _context;

    public CategoryRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<Category>> GetAllAsync(int? departmentId, bool includeInactive)
    {
        var query = _context.Categories
            .AsNoTracking()
            .Include(c => c.Department)
            .AsQueryable();

        if (departmentId.HasValue)
        {
            query = query.Where(c => c.DepartmentId == departmentId.Value);
        }

        if (!includeInactive)
        {
            query = query.Where(c => c.IsActive);
        }

        return await query
            .OrderBy(c => c.Department.Name)
            .ThenBy(c => c.Name)
            .ToListAsync();
    }

    public async Task<Category?> GetByIdAsync(int id)
    {
        return await _context.Categories
            .Include(c => c.Department)
            .FirstOrDefaultAsync(c => c.Id == id);
    }

    public async Task<bool> NameExistsInDepartmentAsync(string name, int departmentId, int? excludeId = null)
    {
        return await _context.Categories.AnyAsync(c =>
            c.DepartmentId == departmentId
            && c.Name == name
            && (excludeId == null || c.Id != excludeId));
    }

    public async Task<bool> IsInUseAsync(int categoryId)
    {
        return await _context.Tickets.AnyAsync(t => t.CategoryId == categoryId);
    }

    public async Task AddAsync(Category category)
    {
        _context.Categories.Add(category);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Category category)
    {
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Category category)
    {
        _context.Categories.Remove(category);
        await _context.SaveChangesAsync();
    }
}