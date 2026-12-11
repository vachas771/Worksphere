using ResolveX.Application.Interfaces;
using ResolveX.Core.Constants;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class SlaEscalationService : ISlaEscalationService
{
    private readonly ITicketRepository _tickets;
    private readonly IUserRepository _users;

    public SlaEscalationService(ITicketRepository tickets, IUserRepository users)
    {
        _tickets = tickets;
        _users = users;
    }

    public async Task<int> RunAsync()
    {
        var now = DateTime.UtcNow;

        var tickets = await _tickets.GetEscalationCandidatesAsync(now);
        if (tickets.Count == 0)
        {
            return 0;
        }

        var superAdminIds = await _users.GetActiveUserIdsInRoleAsync(Roles.SuperAdmin);
        var staffByDepartment = new Dictionary<int, List<string>>();
        var notifications = new List<Notification>();
        var breaches = 0;

        foreach (var ticket in tickets)
        {
            // ---- No first response in time: tell the department's staff ----
            if (ticket.ResponseBreachedAt is null
                && ticket.FirstRespondedAt is null
                && ticket.ResponseDueDate is { } responseDue
                && responseDue < now)
            {
                ticket.ResponseBreachedAt = now;
                breaches++;

                var recipients = new HashSet<string>(
                    await GetDepartmentStaffIdsAsync(ticket.DepartmentId, staffByDepartment));

                AddNotifications(notifications, recipients, ticket,
                    NotificationType.SlaResponseBreach,
                    $"Response overdue: {ticket.TicketNumber}",
                    $"Ticket {ticket.TicketNumber} '{Shorten(ticket.Title)}' ({ticket.Priority}) has had no response. " +
                    $"A response was due by {responseDue:yyyy-MM-dd HH:mm} UTC.");
            }

            // ---- Not resolved in time: tell the assignee and the Super Admins ----
            if (ticket.ResolutionBreachedAt is null
                && ticket.DueDate is { } resolutionDue
                && resolutionDue < now)
            {
                ticket.ResolutionBreachedAt = now;
                breaches++;

                var recipients = new HashSet<string>(superAdminIds);

                if (ticket.AssignedToUserId is not null)
                {
                    recipients.Add(ticket.AssignedToUserId);
                }
                else
                {
                    // Nobody owns it yet: alert the whole department instead.
                    foreach (var id in await GetDepartmentStaffIdsAsync(ticket.DepartmentId, staffByDepartment))
                    {
                        recipients.Add(id);
                    }
                }

                AddNotifications(notifications, recipients, ticket,
                    NotificationType.SlaResolutionBreach,
                    $"Resolution overdue: {ticket.TicketNumber}",
                    $"Ticket {ticket.TicketNumber} '{Shorten(ticket.Title)}' ({ticket.Priority}) was not resolved in time. " +
                    $"It was due by {resolutionDue:yyyy-MM-dd HH:mm} UTC.");
            }
        }

        // Breach flags (on the tracked tickets) and notifications are saved together.
        await _tickets.SaveEscalationAsync(notifications);

        return breaches;
    }

    private async Task<List<string>> GetDepartmentStaffIdsAsync(
        int departmentId, Dictionary<int, List<string>> cache)
    {
        if (!cache.TryGetValue(departmentId, out var ids))
        {
            var staff = await _users.GetActiveStaffByDepartmentAsync(departmentId);
            ids = staff.Select(s => s.Id).ToList();
            cache[departmentId] = ids;
        }

        return ids;
    }

    private static void AddNotifications(
        List<Notification> target,
        IEnumerable<string> recipients,
        Ticket ticket,
        NotificationType type,
        string title,
        string message)
    {
        foreach (var userId in recipients)
        {
            target.Add(new Notification
            {
                UserId = userId,
                TicketId = ticket.Id,
                Type = type,
                Title = title,
                Message = message,
                CreatedAt = DateTime.UtcNow
            });
        }
    }

    private static string Shorten(string text) =>
        text.Length <= 80 ? text : text[..77] + "...";
}