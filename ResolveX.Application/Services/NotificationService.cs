using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Notifications;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;

namespace ResolveX.Application.Services;

public class NotificationService : INotificationService
{
    private readonly INotificationRepository _notifications;
    private readonly ICurrentUserService _currentUser;

    public NotificationService(INotificationRepository notifications, ICurrentUserService currentUser)
    {
        _notifications = notifications;
        _currentUser = currentUser;
    }

    public async Task<PagedResponse<NotificationDto>> GetMyNotificationsAsync(NotificationListQueryDto query)
    {
        var (items, total) = await _notifications.GetForUserAsync(
            _currentUser.UserId, query.UnreadOnly, query.Page, query.PageSize);

        return new PagedResponse<NotificationDto>
        {
            Items = items.Select(ToDto).ToList(),
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = total
        };
    }

    public Task<int> GetUnreadCountAsync()
    {
        return _notifications.GetUnreadCountAsync(_currentUser.UserId);
    }

    public async Task MarkReadAsync(int id)
    {
        // Someone else's notification looks exactly like a missing one.
        if (!await _notifications.MarkReadAsync(id, _currentUser.UserId))
        {
            throw new NotFoundException($"Notification with id {id} was not found.");
        }
    }

    public Task<int> MarkAllReadAsync()
    {
        return _notifications.MarkAllReadAsync(_currentUser.UserId);
    }

    private static NotificationDto ToDto(Notification n) => new()
    {
        Id = n.Id,
        Type = n.Type,
        Title = n.Title,
        Message = n.Message,
        TicketId = n.TicketId,
        IsRead = n.IsRead,
        CreatedAt = n.CreatedAt
    };
}