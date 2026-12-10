using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class CommentRepository : ICommentRepository
{
    private readonly ApplicationDbContext _context;

    public CommentRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(Comment comment, IEnumerable<TicketHistory> history)
    {
        _context.Comments.Add(comment);

        foreach (var entry in history)
        {
            entry.TicketId = comment.TicketId;
            _context.TicketHistories.Add(entry);
        }

        await _context.SaveChangesAsync();   // comment + history in one transaction
    }

    public async Task<Comment?> GetByIdWithAuthorAsync(int id)
    {
        return await _context.Comments
            .AsNoTracking()
            .Include(c => c.Author)
            .FirstOrDefaultAsync(c => c.Id == id);
    }

    public async Task<List<Comment>> GetByTicketIdAsync(int ticketId, bool includeInternal)
    {
        var query = _context.Comments
            .AsNoTracking()
            .Include(c => c.Author)
            .Where(c => c.TicketId == ticketId);

        if (!includeInternal)
        {
            query = query.Where(c => !c.IsInternal);
        }

        return await query.OrderBy(c => c.CreatedAt).ThenBy(c => c.Id).ToListAsync();
    }
}