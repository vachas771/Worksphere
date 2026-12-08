namespace ResolveX.Core.Entities;

public class Attachment
{
    public int Id { get; set; }

    public int TicketId { get; set; }
    public Ticket Ticket { get; set; } = null!;

    public string UploadedByUserId { get; set; } = string.Empty;
    public ApplicationUser UploadedBy { get; set; } = null!;

    /// <summary>Original name shown to users.</summary>
    public string FileName { get; set; } = string.Empty;

    /// <summary>Unique name used on disk (prevents overwrites and path tricks).</summary>
    public string StoredFileName { get; set; } = string.Empty;

    public string ContentType { get; set; } = string.Empty;
    public long FileSize { get; set; }

    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}