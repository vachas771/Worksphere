using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Tickets;

public class CreateCommentDto
{
    [Required]
    [StringLength(2000)]
    public string Content { get; set; } = string.Empty;

    /// <summary>Internal notes are visible to support staff only.</summary>
    public bool IsInternal { get; set; }
}