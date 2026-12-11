using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class SlaPolicyRepository : ISlaPolicyRepository
{
    private readonly ApplicationDbContext _context;

    public SlaPolicyRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<SlaPolicy>> GetAllAsync()
    {
        return await _context.SlaPolicies.AsNoTracking().ToListAsync();
    }

    public async Task<SlaPolicy?> GetByPriorityAsync(TicketPriority priority)
    {
        return await _context.SlaPolicies.FirstOrDefaultAsync(p => p.Priority == priority);
    }

    public async Task UpdateAsync(SlaPolicy policy)
    {
        await _context.SaveChangesAsync();   // the policy is tracked
    }
}