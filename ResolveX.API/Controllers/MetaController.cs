using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Core.Constants;
using ResolveX.Core.Enums;
using ResolveX.Core.Rules;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/meta")]
[Authorize]
public class MetaController : ControllerBase
{
    /// <summary>
    /// Fixed lists (statuses, priorities, asset types, roles...) and limits the UI needs,
    /// so the frontend never hard-codes them.
    /// </summary>
    [HttpGet("lookups")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetLookups()
    {
        return Ok(new
        {
            ticketStatuses = Enum.GetNames<TicketStatus>(),
            ticketPriorities = Enum.GetNames<TicketPriority>(),
            ticketHistoryActions = Enum.GetNames<TicketHistoryAction>(),
            assetTypes = Enum.GetNames<AssetType>(),
            assetStatuses = Enum.GetNames<AssetStatus>(),
            notificationTypes = Enum.GetNames<NotificationType>(),
            roles = Roles.All,
            limits = new
            {
                maxPageSize = 100,
                maxAttachmentMegabytes = AttachmentRules.MaxFileSizeBytes / (1024 * 1024),
                maxAttachmentsPerTicket = AttachmentRules.MaxAttachmentsPerTicket,
                allowedAttachmentExtensions = AttachmentRules.AllowedExtensions,
                reopenWindowDays = TicketWorkflow.ReopenWindowDays
            }
        });
    }
}