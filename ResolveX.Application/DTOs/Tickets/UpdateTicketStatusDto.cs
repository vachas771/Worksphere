using System.ComponentModel.DataAnnotations;
using ResolveX.Core.Enums;

namespace ResolveX.Application.DTOs.Tickets;

public class UpdateTicketStatusDto
{
    /// <summary>InProgress, OnHold or Resolved. (Use /assign, /close and /reopen for the others.)</summary>
    [EnumDataType(typeof(TicketStatus))]
    public TicketStatus Status { get; set; }

    /// <summary>Required for OnHold: why the work is paused.</summary>
    [StringLength(500)]
    public string? Notes { get; set; }

    /// <summary>Required for Resolved: what was done to fix the problem.</summary>
    [StringLength(4000)]
    public string? ResolutionNotes { get; set; }
}