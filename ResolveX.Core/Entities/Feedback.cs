namespace ResolveX.Core.Entities;

public class Feedback
{
    public int Id { get; set; }

    public int TicketId { get; set; }
    public Ticket Ticket { get; set; } = null!;

    public string SubmittedByUserId { get; set; } = string.Empty;
    public ApplicationUser SubmittedBy { get; set; } = null!;

    /// <summary>1 (poor) to 5 (excellent).</summary>
    public int Rating { get; set; }
    public string? Comments { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}