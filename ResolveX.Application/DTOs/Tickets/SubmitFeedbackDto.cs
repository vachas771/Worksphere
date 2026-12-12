using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Tickets;

public class SubmitFeedbackDto
{
    /// <summary>1 (poor) to 5 (excellent).</summary>
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5.")]
    public int Rating { get; set; }

    [StringLength(1000)]
    public string? Comments { get; set; }
}