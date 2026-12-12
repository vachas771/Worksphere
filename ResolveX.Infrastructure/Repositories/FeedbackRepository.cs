using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class FeedbackRepository : IFeedbackRepository
{
    private readonly ApplicationDbContext _context;

    public FeedbackRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Feedback?> GetByTicketIdAsync(int ticketId)
    {
        return await _context.Feedbacks
            .AsNoTracking()
            .Include(f => f.SubmittedBy)
            .FirstOrDefaultAsync(f => f.TicketId == ticketId);
    }

    public async Task<bool> ExistsForTicketAsync(int ticketId)
    {
        return await _context.Feedbacks.AnyAsync(f => f.TicketId == ticketId);
    }

    public async Task AddAsync(Feedback feedback, IEnumerable<TicketHistory> history)
    {
        _context.Feedbacks.Add(feedback);

        foreach (var entry in history)
        {
            entry.TicketId = feedback.TicketId;
            _context.TicketHistories.Add(entry);
        }

        await _context.SaveChangesAsync();   // feedback and history in one transaction
    }
}