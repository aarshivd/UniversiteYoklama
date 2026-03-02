using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Audit işlem türleri
    /// </summary>
    public static class AuditActions
    {
        // Cihaz işlemleri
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
        
        // Token işlemleri
        public const string TokenVersionIncremented = "TOKEN_VERSION_INCREMENTED";
        public const string TokenRevoked = "TOKEN_REVOKED";
        
        // Login işlemleri
        public const string LoginSuccess = "LOGIN_SUCCESS";
        public const string LoginFailed = "LOGIN_FAILED";
        
        // Middleware işlemleri
        public const string MiddlewareDeviceValidationFailed = "MW_DEVICE_VALIDATION_FAILED";
        public const string MiddlewareTokenVersionMismatch = "MW_TOKEN_VERSION_MISMATCH";

        // QR Code işlemleri
        public const string QrCodeRefreshed = "QR_CODE_REFRESHED";
        public const string QrCodeExpired = "QR_CODE_EXPIRED";

        // ─── Course Operations ───
        public const string CourseCreated = "COURSE_CREATED";
        public const string CourseUpdated = "COURSE_UPDATED";
        public const string CourseDeleted = "COURSE_DELETED";
        public const string CourseStudentAssigned = "COURSE_STUDENT_ASSIGNED";
        public const string CourseStudentsBulkAssigned = "COURSE_STUDENTS_BULK_ASSIGNED";
        public const string CourseStudentsExcelImported = "COURSE_STUDENTS_EXCEL_IMPORTED";

        // ─── User Operations ───
        public const string UserCreated = "USER_CREATED";
        public const string UserUpdated = "USER_UPDATED";
        public const string UserDeleted = "USER_DELETED";

        // ─── Attendance/Session Operations ───
        public const string SessionStarted = "SESSION_STARTED";
        public const string SessionEnded = "SESSION_ENDED";
        public const string SessionFinalized = "SESSION_FINALIZED";
        public const string AttendanceSubmitted = "ATTENDANCE_SUBMITTED";

        // ─── Classroom Operations ───
        public const string ClassroomCreated = "CLASSROOM_CREATED";
        public const string ClassroomUpdated = "CLASSROOM_UPDATED";
        public const string ClassroomDeleted = "CLASSROOM_DELETED";

        // ─── Semester Operations ───
        public const string SemesterCreated = "SEMESTER_CREATED";
        public const string SemesterUpdated = "SEMESTER_UPDATED";
        public const string SemesterDeleted = "SEMESTER_DELETED";
        public const string SemesterSetCurrent = "SEMESTER_SET_CURRENT";

        // ─── Excuse Operations ───
        public const string ExcuseSubmitted = "EXCUSE_SUBMITTED";
        public const string ExcuseApproved = "EXCUSE_APPROVED";
        public const string ExcuseRejected = "EXCUSE_REJECTED";

        // ─── Session Override Operations ───
        public const string SessionOverrideCreated = "SESSION_OVERRIDE_CREATED";
        public const string SessionOverrideUpdated = "SESSION_OVERRIDE_UPDATED";
        public const string SessionOverrideDeleted = "SESSION_OVERRIDE_DELETED";

        // ─── Single Session Operations ───
        public const string SingleSessionCreated = "SINGLE_SESSION_CREATED";
        public const string SingleSessionUpdated = "SINGLE_SESSION_UPDATED";
        public const string SingleSessionDeleted = "SINGLE_SESSION_DELETED";

        // ─── Session Template Operations ───
        public const string SessionTemplateDeleted = "SESSION_TEMPLATE_DELETED";

        // ─── Faculty/Department Operations ───
        public const string FacultyCreated = "FACULTY_CREATED";
        public const string FacultyUpdated = "FACULTY_UPDATED";
        public const string FacultyDeleted = "FACULTY_DELETED";
        public const string DepartmentCreated = "DEPARTMENT_CREATED";
        public const string DepartmentUpdated = "DEPARTMENT_UPDATED";
        public const string DepartmentDeleted = "DEPARTMENT_DELETED";

        // ─── Absence Limit Operations ───
        public const string AbsenceLimitUpdated = "ABSENCE_LIMIT_UPDATED";

        // ─── Admin Attendance Management ───
        public const string AttendanceStatusUpdatedByAdmin = "ATTENDANCE_STATUS_UPDATED_BY_ADMIN";
    }

    /// <summary>
    /// Audit log kaydı.
    /// Tüm cihaz işlemleri, giriş denemeleri ve güvenlik olayları loglanır.
    /// GÜVENLİK: Ham fingerprint asla loglanmaz - sadece hash değerleri!
    /// </summary>
    public class AuditLog
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// İşlemi yapan veya hakkında işlem yapılan kullanıcı (varsa)
        /// </summary>
        public int? UserId { get; set; }

        /// <summary>
        /// İşlem türü (AuditActions sabitlerinden)
        /// </summary>
        [Required]
        [StringLength(100)]
        public required string Action { get; set; }

        /// <summary>
        /// İşlem detayları (JSON format)
        /// </summary>
        [Column(TypeName = "nvarchar(max)")]
        public string? Details { get; set; }

        /// <summary>
        /// İstemci IP adresi
        /// </summary>
        [StringLength(45)]
        public string? IpAddress { get; set; }

        /// <summary>
        /// İstemci User-Agent
        /// </summary>
        [StringLength(500)]
        public string? UserAgent { get; set; }

        /// <summary>
        /// İşlemin yapıldığı endpoint
        /// </summary>
        [StringLength(255)]
        public string? Endpoint { get; set; }

        /// <summary>
        /// HTTP metodu
        /// </summary>
        [StringLength(10)]
        public string? HttpMethod { get; set; }

        /// <summary>
        /// İşlem başarılı mı?
        /// </summary>
        public bool IsSuccess { get; set; }

        /// <summary>
        /// Hata mesajı (başarısız işlemlerde)
        /// </summary>
        [StringLength(2000)]
        public string? ErrorMessage { get; set; }

        /// <summary>
        /// Log oluşturulma tarihi
        /// </summary>
        [Required]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// İlişkili entity türü (varsa)
        /// </summary>
        [StringLength(50)]
        public string? EntityType { get; set; }

        /// <summary>
        /// İlişkili entity ID (varsa)
        /// </summary>
        public int? EntityId { get; set; }

        /// <summary>
        /// Cihaz hash değeri (sadece cihaz işlemlerinde)
        /// NOT: Ham fingerprint değil, hash değeri saklanır!
        /// </summary>
        [StringLength(256)]
        public string? DeviceHash { get; set; }

        /// <summary>
        /// Ek metadata (JSON format)
        /// </summary>
        [Column(TypeName = "nvarchar(max)")]
        public string? Metadata { get; set; }

        // Navigation Properties
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}