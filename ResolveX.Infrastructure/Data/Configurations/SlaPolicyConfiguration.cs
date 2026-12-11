using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ResolveX.Core.Entities;

namespace ResolveX.Infrastructure.Data.Configurations;

public class SlaPolicyConfiguration : IEntityTypeConfiguration<SlaPolicy>
{
    public void Configure(EntityTypeBuilder<SlaPolicy> builder)
    {
        builder.Property(p => p.Priority).HasConversion<string>().HasMaxLength(20);

        // Exactly one policy per priority.
        builder.HasIndex(p => p.Priority).IsUnique();

        builder.ToTable(t =>
        {
            t.HasCheckConstraint("CK_SlaPolicy_ResponseMinutes", "`ResponseMinutes` > 0");
            t.HasCheckConstraint("CK_SlaPolicy_ResolutionMinutes", "`ResolutionMinutes` >= `ResponseMinutes`");
        });
    }
}