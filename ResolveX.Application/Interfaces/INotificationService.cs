using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Notifications;

namespace ResolveX.Application.Interfaces;

public interface INotificationService
{
    Task<PagedResponse<NotificationDto>> GetMyNotificationsAsync(NotificationListQueryDto query);
    Task<int> GetUnreadCountAsync();
    Task MarkReadAsync(int id);
    Task<int> MarkAllReadAsync();
}