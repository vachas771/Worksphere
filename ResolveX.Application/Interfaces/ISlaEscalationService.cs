namespace ResolveX.Application.Interfaces;

public interface ISlaEscalationService
{
    /// <summary>Finds newly breached tickets, flags them and notifies the responsible staff. Returns the number of breaches found.</summary>
    Task<int> RunAsync();
}