using ResolveX.Core.Entities;

namespace ResolveX.Core.Interfaces;

public interface INotificationRepository
{
    Task<(List<Notification> Items, int TotalCount)> GetForUserAsync(string userId, bool unreadOnly, int page, int pageSize);
    Task<int> GetUnreadCountAsync(string userId);

    /// <summary>Returns false if the notification does not exist or belongs to someone else.</summary>
    Task<bool> MarkReadAsync(int id, string userId);

    /// <summary>Returns how many notifications were marked.</summary>
    Task<int> MarkAllReadAsync(string userId);
}