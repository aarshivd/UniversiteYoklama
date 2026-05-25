using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public static class AuditActions
    {
        public const string DeviceRegistered = "DEVICE_REGISTERED";
        public const string DeviceMismatch = "DEVICE_MISMATCH";
        public const string DeviceLoginSuccess = "DEVICE_LOGIN_SUCCESS";
        public const string DeviceChangeRequested = "DEVICE_CHANGE_REQUESTED";
        public const string DeviceChangeApproved = "DEVICE_CHANGE_APPROVED";
        public const string DeviceChangeRejected = "DEVICE_CHANGE_REJECTED";
        public const string DeviceChangeCancelled = "DEVICE_CHANGE_CANCELLED";
        public const string DeviceChangeExpired = "DEVICE_CHANGE_EXPIRED";
        public const string DeviceChangeCodeSent = "DEVICE_CHANGE_CODE_SENT";
        public const string DeviceChangeCodeVerified = "DEVICE_CHANGE_CODE_VERIFIED";
        public const string DeviceChangeCodeFailed = "DEVICE_CHANGE_CODE_FAILED";
        public const string DeviceChangeSubmitted = "DEVICE_CHANGE_SUBMITTED";
        public const string DeviceDeactivated = "DEVICE_DEACTIVATED";
        public const string DevicePurged = "DEVICE_PURGED";
        
        public const string TokenVersionIncremented = "TOKEN_VERSION_INCREMENTED";
        public const string TokenRevoked = "TOKEN_REVOKED";
        
        public const string LoginSuccess = "LOGIN_SUCCESS";
        public const string LoginFailed = "LOGIN_FAILED";
        public const string LogoutSuccess = "LOGOUT_SUCCESS";
        public const string MockLocationDetected = "MOCK_LOCATION_DETECTED";
        
        public const string MiddlewareDeviceValidationFailed = "MW_DEVICE_VALIDATION_FAILED";
        public const string MiddlewareTokenVersionMismatch = "MW_TOKEN_VERSION_MISMATCH";

        public const string QrCodeRefreshed = "QR_CODE_REFRESHED";
        public const string QrCodeExpired = "QR_CODE_EXPIRED";

        public const string CourseCreated = "COURSE_CREATED";
        public const string CourseUpdated = "COURSE_UPDATED";
        public const string CourseDeleted = "COURSE_DELETED";
        public const string CourseStudentAssigned = "COURSE_STUDENT_ASSIGNED";
        public const string CourseStudentsBulkAssigned = "COURSE_STUDENTS_BULK_ASSIGNED";
        public const string CourseStudentsExcelImported = "COURSE_STUDENTS_EXCEL_IMPORTED";

        public const string UserCreated = "USER_CREATED";
        public const string UserUpdated = "USER_UPDATED";
        public const string UserDeleted = "USER_DELETED";

        public const string SessionStarted = "SESSION_STARTED";
        public const string SessionEnded = "SESSION_ENDED";
        public const string SessionFinalized = "SESSION_FINALIZED";
        public const string AttendanceSubmitted = "ATTENDANCE_SUBMITTED";

        public const string ClassroomCreated = "CLASSROOM_CREATED";
        public const string ClassroomUpdated = "CLASSROOM_UPDATED";
        public const string ClassroomDeleted = "CLASSROOM_DELETED";

        public const string SemesterCreated = "SEMESTER_CREATED";
        public const string SemesterUpdated = "SEMESTER_UPDATED";
        public const string SemesterDeleted = "SEMESTER_DELETED";
        public const string SemesterSetCurrent = "SEMESTER_SET_CURRENT";

        public const string ExcuseSubmitted = "EXCUSE_SUBMITTED";
        public const string ExcuseApproved = "EXCUSE_APPROVED";
        public const string ExcuseRejected = "EXCUSE_REJECTED";
        public const string ExcuseApprovedByTeacher = "EXCUSE_APPROVED_BY_TEACHER";
        public const string ExcuseRejectedByTeacher = "EXCUSE_REJECTED_BY_TEACHER";
        public const string ExcuseAdminOverride = "EXCUSE_ADMIN_OVERRIDE";

        public const string SessionOverrideCreated = "SESSION_OVERRIDE_CREATED";
        public const string SessionOverrideUpdated = "SESSION_OVERRIDE_UPDATED";
        public const string SessionOverrideDeleted = "SESSION_OVERRIDE_DELETED";

        public const string SingleSessionCreated = "SINGLE_SESSION_CREATED";
        public const string SingleSessionUpdated = "SINGLE_SESSION_UPDATED";
        public const string SingleSessionDeleted = "SINGLE_SESSION_DELETED";

        public const string SessionTemplateDeleted = "SESSION_TEMPLATE_DELETED";

        public const string FacultyCreated = "FACULTY_CREATED";
        public const string FacultyUpdated = "FACULTY_UPDATED";
        public const string FacultyDeleted = "FACULTY_DELETED";
        public const string DepartmentCreated = "DEPARTMENT_CREATED";
        public const string DepartmentUpdated = "DEPARTMENT_UPDATED";
        public const string DepartmentDeleted = "DEPARTMENT_DELETED";

        public const string AbsenceLimitUpdated = "ABSENCE_LIMIT_UPDATED";

        public const string AttendanceStatusUpdatedByAdmin = "ATTENDANCE_STATUS_UPDATED_BY_ADMIN";

        public const string AttendanceManuallyMarked = "ATTENDANCE_MANUALLY_MARKED";

        public const string BlockAttendanceStarted = "BLOCK_ATTENDANCE_STARTED";
        public const string BlockAttendanceFinalized = "BLOCK_ATTENDANCE_FINALIZED";

        public const string BackupCodesGenerated = "BACKUP_CODES_GENERATED";
        public const string BackupCodeUsed = "BACKUP_CODE_USED";
        public const string BackupCodeInvalid = "BACKUP_CODE_INVALID";
        public const string BackupCodeLogin = "BACKUP_CODE_LOGIN";
        public const string WebAuthnCredentialsRevokedViaBackup = "WEBAUTHN_CREDENTIALS_REVOKED_VIA_BACKUP";

        public const string DPoPValidationFailed = "DPOP_VALIDATION_FAILED";
        public const string HostHeaderRejected = "HOST_HEADER_REJECTED";

        public const string DataExported = "DATA_EXPORTED";

        public const string NotificationCreated = "NOTIFICATION_CREATED";
        public const string NotificationPushSent = "NOTIFICATION_PUSH_SENT";
        public const string NotificationRetentionRun = "NOTIFICATION_RETENTION_RUN";

        public const string ReportExported = "REPORT_EXPORTED";
        public const string ReportViewed = "REPORT_VIEWED";

        public const string FileUploaded = "FILE_UPLOADED";
        public const string FileDownloaded = "FILE_DOWNLOADED";
        public const string FileDeleted = "FILE_DELETED";
        public const string ProfilePhotoUploaded = "PROFILE_PHOTO_UPLOADED";
        public const string ProfilePhotoDeleted = "PROFILE_PHOTO_DELETED";
        public const string OrphanFilesCleanedUp = "ORPHAN_FILES_CLEANED_UP";
    }

    public class AuditLog
    {
        [Key]
        public int Id { get; set; }

        public int? UserId { get; set; }

        [Required]
        [StringLength(100)]
        public required string Action { get; set; }

        [Column(TypeName = "nvarchar(max)")]
        public string? Details { get; set; }

        [StringLength(45)]
        public string? IpAddress { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(255)]
        public string? Endpoint { get; set; }

        [StringLength(10)]
        public string? HttpMethod { get; set; }

        public bool IsSuccess { get; set; }

        [StringLength(2000)]
        public string? ErrorMessage { get; set; }

        [StringLength(50)]
        public string? ErrorCode { get; set; }

        [Required]
        public DateTime CreatedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [StringLength(50)]
        public string? EntityType { get; set; }

        public int? EntityId { get; set; }

        [StringLength(256)]
        public string? DeviceHash { get; set; }

        [Column(TypeName = "nvarchar(max)")]
        public string? Metadata { get; set; }

        public bool IsAnonymized { get; set; } = false;

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
