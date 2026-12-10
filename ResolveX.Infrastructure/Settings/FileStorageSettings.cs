namespace ResolveX.Infrastructure.Settings;

public class FileStorageSettings
{
    /// <summary>Folder for uploaded files. A relative path is placed under the API project folder.</summary>
    public string RootPath { get; set; } = "uploads";
}