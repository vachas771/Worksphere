using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Common;
using ResolveX.Application.DTOs.Notifications;
using ResolveX.Application.Interfaces;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    /// <summary>The caller's own notifications, newest first.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<NotificationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine([FromQuery] NotificationListQueryDto query)
    {
        return Ok(await _notificationService.GetMyNotificationsAsync(query));
    }

    /// <summary>Number of unread notifications (for a badge in the UI).</summary>
    [HttpGet("unread-count")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUnreadCount()
    {
        return Ok(new { count = await _notificationService.GetUnreadCountAsync() });
    }

    [HttpPost("{id:int}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarkRead(int id)
    {
        await _notificationService.MarkReadAsync(id);
        return NoContent();
    }

    [HttpPost("read-all")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkAllRead()
    {
        return Ok(new { marked = await _notificationService.MarkAllReadAsync() });
    }
}