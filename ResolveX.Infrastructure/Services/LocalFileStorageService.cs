using ResolveX.Application.Interfaces;
using ResolveX.Infrastructure.Settings;

namespace ResolveX.Infrastructure.Services;

public class LocalFileStorageService : IFileStorageService
{
    private readonly string _root;

    public LocalFileStorageService(FileStorageSettings settings)
    {
        _root = Path.GetFullPath(settings.RootPath);
        Directory.CreateDirectory(_root);
    }

    public async Task<string> SaveAsync(Stream content, string extension)
    {
        // A random name: no collisions, and the user's file name can never influence the path.
        var storedName = Guid.NewGuid().ToString("N") + extension.ToLowerInvariant();
        var path = Path.Combine(_root, storedName);

        await using var target = new FileStream(
            path, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true);

        await content.CopyToAsync(target);

        return storedName;
    }

    public Stream? OpenRead(string storedFileName)
    {
        var path = ResolvePath(storedFileName);

        return File.Exists(path)
            ? new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true)
            : null;
    }

    public void Delete(string storedFileName)
    {
        var path = ResolvePath(storedFileName);

        if (File.Exists(path))
        {
            File.Delete(path);
        }
    }

    private string ResolvePath(string storedFileName)
    {
        // Accept a plain file name only, which blocks "../../" path tricks.
        if (storedFileName != Path.GetFileName(storedFileName))
        {
            throw new InvalidOperationException("Invalid stored file name.");
        }

        return Path.Combine(_root, storedFileName);
    }
}