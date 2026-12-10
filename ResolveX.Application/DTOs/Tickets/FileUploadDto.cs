namespace ResolveX.Application.DTOs.Tickets;

public class FileUploadDto
{
    public string FileName { get; set; } = string.Empty;
    public long Length { get; set; }
    public Stream Content { get; set; } = Stream.Null;
}