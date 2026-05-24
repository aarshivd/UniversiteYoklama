namespace UniversiteYoklamaAPI.Services.Schedule;

public static class SessionOverrideMessageKeys
{
    public const string NotFound = "sessionOverride.errors.notFound";
    public const string InvalidTime = "sessionOverride.errors.invalidTime";
    public const string BoundaryViolation = "sessionOverride.errors.boundaryViolation";
    public const string Duplicate = "sessionOverride.errors.duplicate";
    public const string ConflictTeacher = "sessionOverride.errors.conflictTeacher";
    public const string ConflictClassroom = "sessionOverride.errors.conflictClassroom";
    public const string CancelledQrBlocked = "session.cancelledQrBlocked";

    public const string NotifyAddedTitle = "notifications.title.scheduleOverrideAdded";
    public const string NotifyChangedTitle = "notifications.title.scheduleOverrideChanged";
    public const string NotifyRemovedTitle = "notifications.title.scheduleOverrideRemoved";

    public const string NotifyAddedBody = "notifications.body.scheduleOverrideAdded";
    public const string NotifyChangedBody = "notifications.body.scheduleOverrideChanged";
    public const string NotifyRemovedBody = "notifications.body.scheduleOverrideRemoved";
}
