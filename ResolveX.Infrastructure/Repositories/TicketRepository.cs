using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class TicketRepository : ITicketRepository
{
    // Turns the text priority into a number so "Critical" sorts above "High" above "Medium" above "Low".
    private static readonly Expression<Func<Ticket, int>> PriorityRank = t =>
        t.Priority == TicketPriority.Critical ? 4 :
        t.Priority == TicketPriority.High ? 3 :
        t.Priority == TicketPriority.Medium ? 2 : 1;

    private readonly ApplicationDbContext _context;

    public TicketRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(Ticket ticket, IEnumerable<TicketHistory> history)
    {
        // The final number needs the database-generated Id, so the first save uses a unique placeholder.
        ticket.TicketNumber = "TMP-" + Guid.NewGuid().ToString("N")[..12];

        await using var transaction = await _context.Database.BeginTransactionAsync();

        _context.Tickets.Add(ticket);
        await _context.SaveChangesAsync();   // the Id now exists

        ticket.TicketNumber = $"RX-{ticket.CreatedAt.Year}-{ticket.Id:D6}";

        foreach (var entry in history)
        {
            entry.TicketId = ticket.Id;
            _context.TicketHistories.Add(entry);
        }

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
    }

    public async Task<Ticket?> GetByIdWithDetailsAsync(int id)
    {
        return await _context.Tickets
            .AsNoTracking()
            .Include(t => t.Category)
            .Include(t => t.Department)
            .Include(t => t.CreatedBy)
            .Include(t => t.Asset)
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);
    }
    
    public async Task<Ticket?> GetByIdForUpdateAsync(int id)
    {
        // No AsNoTracking: EF watches this object so SaveChanges writes only what changed.
        return await _context.Tickets
            .Include(t => t.Department)
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task UpdateAsync(Ticket ticket, IEnumerable<TicketHistory> history)
    {
        foreach (var entry in history)
        {
            entry.TicketId = ticket.Id;
            _context.TicketHistories.Add(entry);
        }

        // One SaveChanges runs as one database transaction: the ticket change and its
        // history rows are saved together or not at all.
        await _context.SaveChangesAsync();
    }
    public async Task<(List<Ticket> Items, int TotalCount)> GetPagedAsync(TicketFilter filter)
    {
        var query = _context.Tickets
            .AsNoTracking()
            .Include(t => t.Category)
            .Include(t => t.Department)
            .Include(t => t.CreatedBy)
            .Include(t => t.Asset)
            .Include(t => t.AssignedTo)
            .AsQueryable();

        // ----- Scope (what the caller may see at all) -----
        if (filter.RestrictToCreatorId is not null)
        {
            query = query.Where(t => t.CreatedByUserId == filter.RestrictToCreatorId);
        }

        if (filter.RestrictToDepartmentId.HasValue)
        {
            query = query.Where(t => t.DepartmentId == filter.RestrictToDepartmentId.Value);
        }

        // ----- Optional filters -----
        if (filter.Status.HasValue)
        {
            query = query.Where(t => t.Status == filter.Status.Value);
        }

        if (filter.Priority.HasValue)
        {
            query = query.Where(t => t.Priority == filter.Priority.Value);
        }

        if (filter.CategoryId.HasValue)
        {
            query = query.Where(t => t.CategoryId == filter.CategoryId.Value);
        }

        if (filter.DepartmentId.HasValue)
        {
            query = query.Where(t => t.DepartmentId == filter.DepartmentId.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.AssignedToUserId))
        {
            query = query.Where(t => t.AssignedToUserId == filter.AssignedToUserId);
        }

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim();
            query = query.Where(t => t.Title.Contains(search) || t.TicketNumber.Contains(search));
        }
        if (filter.SlaBreached == true)
        {
            query = query.Where(t => t.ResponseBreachedAt != null || t.ResolutionBreachedAt != null);
        }
        if (filter.AssetId.HasValue)
        {
            query = query.Where(t => t.AssetId == filter.AssetId.Value);
        }
        else if (filter.SlaBreached == false)
        {
            query = query.Where(t => t.ResponseBreachedAt == null && t.ResolutionBreachedAt == null);
        }
        var totalCount = await query.CountAsync();

        var items = await ApplySorting(query, filter)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        return (items, totalCount);
    }

    private static IOrderedQueryable<Ticket> ApplySorting(IQueryable<Ticket> query, TicketFilter filter)
    {
        var desc = filter.Descending;

        IOrderedQueryable<Ticket> ordered = filter.SortBy.ToLowerInvariant() switch
        {
            "ticketnumber" => desc ? query.OrderByDescending(t => t.TicketNumber) : query.OrderBy(t => t.TicketNumber),
            "title"        => desc ? query.OrderByDescending(t => t.Title)        : query.OrderBy(t => t.Title),
            "updatedat"    => desc ? query.OrderByDescending(t => t.UpdatedAt)    : query.OrderBy(t => t.UpdatedAt),
            "duedate"      => desc ? query.OrderByDescending(t => t.DueDate)      : query.OrderBy(t => t.DueDate),
            "priority"     => desc ? query.OrderByDescending(PriorityRank)        : query.OrderBy(PriorityRank),
            _              => desc ? query.OrderByDescending(t => t.CreatedAt)    : query.OrderBy(t => t.CreatedAt)
        };

        // A tie-breaker keeps page boundaries stable when many rows share the same value.
        return ordered.ThenBy(t => t.Id);
    }
    public async Task<List<TicketHistory>> GetHistoryAsync(int ticketId)
    {
        return await _context.TicketHistories
            .AsNoTracking()
            .Include(h => h.ChangedBy)
            .Where(h => h.TicketId == ticketId)
            .OrderBy(h => h.CreatedAt).ThenBy(h => h.Id)
            .ToListAsync();
    }
    public async Task<List<Ticket>> GetEscalationCandidatesAsync(DateTime nowUtc)
    {
        // Tracked on purpose: the escalation service sets the "breached" flags on these objects.
        return await _context.Tickets
            .Where(t => t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed)
            .Where(t =>
                (t.ResponseBreachedAt == null && t.FirstRespondedAt == null
                    && t.ResponseDueDate != null && t.ResponseDueDate < nowUtc)
                ||
                (t.ResolutionBreachedAt == null
                    && t.DueDate != null && t.DueDate < nowUtc))
            .ToListAsync();
    }

    public async Task SaveEscalationAsync(IEnumerable<Notification> notifications)
    {
        _context.Notifications.AddRange(notifications);

        // One SaveChanges = one transaction: the breach flags on the tracked tickets and the
        // notifications are saved together, so a breach is never flagged without being notified.
        await _context.SaveChangesAsync();
    }

    public async Task MarkFirstRespondedAsync(int ticketId, DateTime whenUtc)
    {
        // A single UPDATE that only touches a ticket with no response yet (safe if two people respond at once).
        await _context.Tickets
            .Where(t => t.Id == ticketId && t.FirstRespondedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.FirstRespondedAt, (DateTime?)whenUtc));
    }

    public async Task<bool> HasFeedbackAsync(int ticketId)
    {
        return await _context.Feedbacks.AnyAsync(f => f.TicketId == ticketId);
    }
}