using ResolveX.Application.DTOs.Tickets;

namespace ResolveX.Application.Interfaces;

public interface IAttachmentService
{
    Task<AttachmentDto> UploadAsync(int ticketId, FileUploadDto file);
    Task<IReadOnlyList<AttachmentDto>> GetByTicketAsync(int ticketId);
    Task<AttachmentDownloadDto> DownloadAsync(int attachmentId);
}