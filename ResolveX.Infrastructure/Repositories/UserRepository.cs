using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class UserRepository : IUserRepository
{
    private readonly ApplicationDbContext _context;

    public UserRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int?> GetDepartmentIdAsync(string userId)
    {
        return await _context.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => u.DepartmentId)
            .FirstOrDefaultAsync();
    }
}