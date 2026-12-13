using ResolveX.API.Services;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;

namespace ResolveX.API.Extensions;

public static class ApplicationServiceExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();

        services.AddScoped<IDepartmentService, DepartmentService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<ITicketService, TicketService>();
        services.AddScoped<ITicketAccessService, TicketAccessService>();
        services.AddScoped<ICommentService, CommentService>();
        services.AddScoped<IAttachmentService, AttachmentService>();
        services.AddScoped<IFeedbackService, FeedbackService>();
        services.AddScoped<IAssetService, AssetService>();
        services.AddScoped<ISlaPolicyService, SlaPolicyService>();
        services.AddScoped<ISlaEscalationService, SlaEscalationService>();
        services.AddScoped<INotificationService, NotificationService>();

        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<ISessionService, SessionService>();

        return services;
    }
}