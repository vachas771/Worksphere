namespace ResolveX.Core.Constants;

public static class Roles
{
    public const string Employee = "Employee";
    public const string ITSupport = "ITSupport";
    public const string HRAdmin = "HRAdmin";          // HR / Administration
    public const string SuperAdmin = "SuperAdmin";

    /// <summary>Comma-separated list: [Authorize(Roles = Roles.SupportStaff)] allows ANY of these.</summary>
    public const string SupportStaff = ITSupport + "," + HRAdmin + "," + SuperAdmin;

    /// <summary>Who keeps the asset registry.</summary>
    public const string AssetManagers = ITSupport + "," + SuperAdmin;

    public static readonly string[] All = { Employee, ITSupport, HRAdmin, SuperAdmin };
}