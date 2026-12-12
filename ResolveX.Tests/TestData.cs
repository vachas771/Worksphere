using ResolveX.Core.Entities;
using ResolveX.Core.Enums;

namespace ResolveX.Tests;

internal static class TestData
{
    /// <summary>A fully populated ticket (the services read its related objects).</summary>
    public static Ticket CreateTicket(
        int id = 1,
        TicketStatus status = TicketStatus.PendingAssignment,
        string createdBy = "employee-1",
        string? assignedTo = null,
        int departmentId = 1)
    {
        return new Ticket
        {
            Id = id,
            TicketNumber = $"RX-2026-{id:D6}",
            Title = "VPN not connecting",
            Description = "Cannot connect to the VPN from home.",
            Status = status,
            Priority = TicketPriority.High,
            CreatedByUserId = createdBy,
            CreatedBy = new ApplicationUser { Id = createdBy, FullName = "Requester" },
            AssignedToUserId = assignedTo,
            AssignedTo = assignedTo is null ? null : new ApplicationUser { Id = assignedTo, FullName = "Assignee" },
            DepartmentId = departmentId,
            Department = new Department { Id = departmentId, Name = "IT Support", IsSupportDepartment = true },
            CategoryId = 1,
            Category = new Category { Id = 1, Name = "VPN" },
            CreatedAt = DateTime.UtcNow.AddHours(-2)
        };
    }
}