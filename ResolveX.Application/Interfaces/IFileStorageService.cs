namespace ResolveX.Application.Interfaces;

public interface IFileStorageService
{
    /// <summary>Saves the stream under a new random name and returns that name.</summary>
    Task<string> SaveAsync(Stream content, string extension);

    /// <summary>Opens a stored file for reading, or returns null if it does not exist.</summary>
    Stream? OpenRead(string storedFileName);

    void Delete(string storedFileName);
}