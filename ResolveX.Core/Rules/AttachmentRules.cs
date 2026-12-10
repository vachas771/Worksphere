namespace ResolveX.Core.Rules;

/// <summary>Limits and allowed file types for ticket attachments.</summary>
public static class AttachmentRules
{
    public const long MaxFileSizeBytes = 5 * 1024 * 1024;                 // 5 MB
    public const long MaxRequestSizeBytes = MaxFileSizeBytes + 1024 * 1024; // upload body incl. form overhead
    public const int MaxAttachmentsPerTicket = 10;
    public const int MaxFileNameLength = 255;

    // The content type comes from OUR table, never from what the client claims.
    private static readonly Dictionary<string, string> ContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".pdf"] = "application/pdf",
        [".txt"] = "text/plain",
        [".log"] = "text/plain",
        [".csv"] = "text/csv",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [".xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    };

    // "Magic numbers": the first bytes of a genuine file of that type.
    private static readonly Dictionary<string, byte[]> Signatures = new(StringComparer.OrdinalIgnoreCase)
    {
        [".png"] = new byte[] { 0x89, 0x50, 0x4E, 0x47 },
        [".jpg"] = new byte[] { 0xFF, 0xD8, 0xFF },
        [".jpeg"] = new byte[] { 0xFF, 0xD8, 0xFF },
        [".pdf"] = new byte[] { 0x25, 0x50, 0x44, 0x46 },
        [".docx"] = new byte[] { 0x50, 0x4B, 0x03, 0x04 },   // Office files are ZIP archives
        [".xlsx"] = new byte[] { 0x50, 0x4B, 0x03, 0x04 }
    };

    public static IReadOnlyCollection<string> AllowedExtensions => ContentTypes.Keys;

    public static bool TryGetContentType(string extension, out string contentType)
    {
        if (ContentTypes.TryGetValue(extension, out var value))
        {
            contentType = value;
            return true;
        }

        contentType = string.Empty;
        return false;
    }

    /// <summary>True if the file starts with the bytes expected for its extension (text types have no signature).</summary>
    public static bool HasValidSignature(string extension, ReadOnlySpan<byte> header)
    {
        if (!Signatures.TryGetValue(extension, out var signature))
        {
            return true;
        }

        return header.Length >= signature.Length
            && header[..signature.Length].SequenceEqual(signature.AsSpan());
    }
}