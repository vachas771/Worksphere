using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Tickets;

public class ReopenTicketDto
{
    [Required]
    [StringLength(500, MinimumLength = 5)]
    public string Reason { get; set; } = string.Empty;
}