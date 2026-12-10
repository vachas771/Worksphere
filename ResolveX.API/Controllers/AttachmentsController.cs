using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Rules;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public class AttachmentsController : ControllerBase
{
    private readonly IAttachmentService _attachmentService;

    public AttachmentsController(IAttachmentService attachmentService)
    {
        _attachmentService = attachmentService;
    }

    /// <summary>Lists the attachments of a ticket (file details only).</summary>
    [HttpGet("tickets/{ticketId:int}/attachments")]
    [ProducesResponseType(typeof(IReadOnlyList<AttachmentDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByTicket(int ticketId)
    {
        return Ok(await _attachmentService.GetByTicketAsync(ticketId));
    }

    /// <summary>Uploads one file (form field name: file). Max 5 MB; png, jpg, pdf, txt, log, csv, docx, xlsx.</summary>
    [HttpPost("tickets/{ticketId:int}/attachments")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(AttachmentRules.MaxRequestSizeBytes)]
    [ProducesResponseType(typeof(AttachmentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Upload(int ticketId, IFormFile file)
    {
        if (file is null || file.Length == 0)
        {
            throw new BadRequestException("No file was uploaded. Send the file in a form field named 'file'.");
        }

        await using var stream = file.OpenReadStream();

        var created = await _attachmentService.UploadAsync(ticketId, new FileUploadDto
        {
            FileName = file.FileName,
            Length = file.Length,
            Content = stream
        });

        return CreatedAtAction(nameof(Download), new { id = created.Id }, created);
    }

    /// <summary>Downloads an attachment. Requires the same access as the ticket itself.</summary>
    [HttpGet("attachments/{id:int}/download")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Download(int id)
    {
        var file = await _attachmentService.DownloadAsync(id);

        Response.Headers["X-Content-Type-Options"] = "nosniff";

        // Giving a file name makes the response "Content-Disposition: attachment".
        return File(file.Content, file.ContentType, file.FileName);
    }
}