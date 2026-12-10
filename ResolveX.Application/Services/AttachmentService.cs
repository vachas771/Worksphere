using ResolveX.Application.DTOs.Tickets;
using ResolveX.Application.Exceptions;
using ResolveX.Application.Interfaces;
using ResolveX.Core.Entities;
using ResolveX.Core.Enums;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Rules;

namespace ResolveX.Application.Services;

public class AttachmentService : IAttachmentService
{
    private readonly ITicketAccessService _access;
    private readonly IAttachmentRepository _attachments;
    private readonly IFileStorageService _storage;
    private readonly ICurrentUserService _currentUser;

    public AttachmentService(
        ITicketAccessService access,
        IAttachmentRepository attachments,
        IFileStorageService storage,
        ICurrentUserService currentUser)
    {
        _access = access;
        _attachments = attachments;
        _storage = storage;
        _currentUser = currentUser;
    }

    public async Task<AttachmentDto> UploadAsync(int ticketId, FileUploadDto file)
    {
        var ticket = await _access.GetTicketForViewAsync(ticketId);

        if (ticket.Status == TicketStatus.Closed)
        {
            throw new ConflictException("This ticket is closed. Reopen it to add attachments.");
        }

        var displayName = CleanFileName(file.FileName);
        var extension = Path.GetExtension(displayName).ToLowerInvariant();

        if (!AttachmentRules.TryGetContentType(extension, out var contentType))
        {
            throw new BadRequestException(
                $"Files of type '{extension}' are not allowed. Allowed types: {string.Join(", ", AttachmentRules.AllowedExtensions)}.");
        }

        if (file.Length <= 0)
        {
            throw new BadRequestException("The uploaded file is empty.");
        }

        if (file.Length > AttachmentRules.MaxFileSizeBytes)
        {
            throw new BadRequestException(
                $"The file is too large. The maximum size is {AttachmentRules.MaxFileSizeBytes / (1024 * 1024)} MB.");
        }

        if (await _attachments.CountByTicketAsync(ticketId) >= AttachmentRules.MaxAttachmentsPerTicket)
        {
            throw new ConflictException(
                $"A ticket can have at most {AttachmentRules.MaxAttachmentsPerTicket} attachments.");
        }

        await EnsureContentMatchesExtensionAsync(file.Content, extension);

        var storedFileName = await _storage.SaveAsync(file.Content, extension);

        try
        {
            var userId = _currentUser.UserId;

            var attachment = new Attachment
            {
                TicketId = ticket.Id,
                UploadedByUserId = userId,
                FileName = displayName,
                StoredFileName = storedFileName,
                ContentType = contentType,
                FileSize = file.Length,
                UploadedAt = DateTime.UtcNow
            };

            var history = new List<TicketHistory>
            {
                new()
                {
                    ChangedByUserId = userId,
                    Action = TicketHistoryAction.AttachmentAdded,
                    Notes = displayName
                }
            };

            await _attachments.AddAsync(attachment, history);

            var saved = await _attachments.GetByIdAsync(attachment.Id)
                ?? throw new NotFoundException("The attachment could not be loaded after saving.");

            return ToDto(saved);
        }
        catch
        {
            _storage.Delete(storedFileName);   // never leave an orphan file on disk
            throw;
        }
    }

    public async Task<IReadOnlyList<AttachmentDto>> GetByTicketAsync(int ticketId)
    {
        await _access.GetTicketForViewAsync(ticketId);

        var items = await _attachments.GetByTicketIdAsync(ticketId);
        return items.Select(ToDto).ToList();
    }

    public async Task<AttachmentDownloadDto> DownloadAsync(int attachmentId)
    {
        var attachment = await _attachments.GetByIdAsync(attachmentId)
            ?? throw new NotFoundException($"Attachment with id {attachmentId} was not found.");

        // Same access rule as the ticket it belongs to.
        await _access.GetTicketForViewAsync(attachment.TicketId);

        var stream = _storage.OpenRead(attachment.StoredFileName)
            ?? throw new NotFoundException("The file is no longer available.");

        return new AttachmentDownloadDto
        {
            Content = stream,
            FileName = attachment.FileName,
            ContentType = attachment.ContentType
        };
    }

    // ---------------------------------------------------------------- helpers

    /// <summary>Keeps only a plain, safe file name (no folders, no illegal characters).</summary>
    private static string CleanFileName(string fileName)
    {
        var name = Path.GetFileName(fileName ?? string.Empty);

        foreach (var invalid in Path.GetInvalidFileNameChars())
        {
            name = name.Replace(invalid.ToString(), string.Empty);
        }

        name = name.Trim();

        if (name.Length == 0 || name.Length > AttachmentRules.MaxFileNameLength)
        {
            throw new BadRequestException("The file name is missing or too long.");
        }

        return name;
    }

    private static async Task EnsureContentMatchesExtensionAsync(Stream content, string extension)
    {
        var header = new byte[8];
        var total = 0;

        while (total < header.Length)
        {
            var read = await content.ReadAsync(header.AsMemory(total, header.Length - total));
            if (read == 0) break;
            total += read;
        }

        if (!AttachmentRules.HasValidSignature(extension, header.AsSpan(0, total)))
        {
            throw new BadRequestException("The file content does not match its file extension.");
        }

        if (!content.CanSeek)
        {
            throw new InvalidOperationException("The upload stream cannot be rewound.");
        }

        content.Position = 0;   // go back to the start so the whole file gets saved
    }

    private static AttachmentDto ToDto(Attachment a) => new()
    {
        Id = a.Id,
        TicketId = a.TicketId,
        FileName = a.FileName,
        ContentType = a.ContentType,
        FileSize = a.FileSize,
        UploadedByName = a.UploadedBy.FullName,
        UploadedAt = a.UploadedAt
    };
}