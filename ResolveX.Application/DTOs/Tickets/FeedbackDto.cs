namespace ResolveX.Application.DTOs.Tickets;

public class FeedbackDto
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public int Rating { get; set; }
    public string? Comments { get; set; }
    public string SubmittedByName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}