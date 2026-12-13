using System.ComponentModel.DataAnnotations;

namespace ResolveX.Application.DTOs.Auth;

public class RefreshRequestDto
{
    [Required]
    [StringLength(512)]
    public string RefreshToken { get; set; } = string.Empty;
}