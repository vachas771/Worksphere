using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class AttachmentRepository : IAttachmentRepository
{
    private readonly ApplicationDbContext _context;

    public AttachmentRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(Attachment attachment, IEnumerable<TicketHistory> history)
    {
        _context.Attachments.Add(attachment);

        foreach (var entry in history)
        {
            entry.TicketId = attachment.TicketId;
            _context.TicketHistories.Add(entry);
        }

        await _context.SaveChangesAsync();
    }

    public async Task<Attachment?> GetByIdAsync(int id)
    {
        return await _context.Attachments
            .AsNoTracking()
            .Include(a => a.UploadedBy)
            .FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<List<Attachment>> GetByTicketIdAsync(int ticketId)
    {
        return await _context.Attachments
            .AsNoTracking()
            .Include(a => a.UploadedBy)
            .Where(a => a.TicketId == ticketId)
            .OrderBy(a => a.UploadedAt).ThenBy(a => a.Id)
            .ToListAsync();
    }

    public async Task<int> CountByTicketAsync(int ticketId)
    {
        return await _context.Attachments.CountAsync(a => a.TicketId == ticketId);
    }
}