using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Tickets;

public class AssignTicketDto
{
    [Required]
    public string AssigneeUserId { get; set; } = string.Empty;
}