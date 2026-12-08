using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ResolveX.Core.Entities;

namespace ResolveX.Infrastructure.Data.Configurations;

public class FeedbackConfiguration : IEntityTypeConfiguration<Feedback>
{
    public void Configure(EntityTypeBuilder<Feedback> builder)
    {
        builder.Property(f => f.Comments).HasMaxLength(1000);

        // The database itself rejects ratings outside 1-5.
        builder.ToTable(t => t.HasCheckConstraint("CK_Feedback_Rating", "`Rating` >= 1 AND `Rating` <= 5"));

        // One feedback per ticket (one-to-one).
        builder.HasOne(f => f.Ticket)
            .WithOne(t => t.Feedback)
            .HasForeignKey<Feedback>(f => f.TicketId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(f => f.SubmittedBy)
            .WithMany()
            .HasForeignKey(f => f.SubmittedByUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}