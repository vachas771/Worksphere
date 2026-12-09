namespace ResolveX.Core.Constants;

public static class Roles
{
    public const string Employee = "Employee";
    public const string ITSupport = "ITSupport";
    public const string HRAdmin = "HRAdmin";          // HR / Administration
    public const string SuperAdmin = "SuperAdmin";

    public static readonly string[] All = { Employee, ITSupport, HRAdmin, SuperAdmin };
}