using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    
    public static class DeviceErrorCodes
    {
        public const string DeviceRequired = "DEVICE_REQUIRED";
        
        public const string DeviceMismatch = "DEVICE_MISMATCH";
        
        public const string NoActiveDevice = "NO_ACTIVE_DEVICE";
        
        public const string TokenRevoked = "TOKEN_REVOKED";
        
        public const string TokenVersionMismatch = "TOKEN_VERSION_MISMATCH";
        
        public const string PendingRequestExists = "PENDING_REQUEST_EXISTS";
        
        public const string RateLimitExceeded = "RATE_LIMIT_EXCEEDED";
        
        public const string Unauthorized = "UNAUTHORIZED";
    }


    public class AuthResponseWithDeviceDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? Token { get; set; }
        public UserDto? User { get; set; }

        public bool WebAuthnRequired { get; set; } = false;

        public bool WebAuthnRegistered { get; set; } = false;

        public string? AssertionOptionsJson { get; set; }

        public string? RegistrationOptionsJson { get; set; }

        public bool ForcePasswordChange { get; set; } = false;

        public bool DeviceBindingRequired { get; set; } = false;

        public bool DeviceConflict { get; set; } = false;

        public string? TempToken { get; set; }

        public bool RequireDeviceChange { get; set; } = false;

        public string? DeviceSecurityLevel { get; set; }

        public int? RiskScore { get; set; }
        public string? RiskAction { get; set; }
        public List<string>? RiskReasons { get; set; }

        public int? RemainingBackupCodes { get; set; }

        public bool BackupCodeLowWarning { get; set; }
    }

    public class AttestationChallengeResponse
    {
        public required string Challenge { get; set; }
    }

    public class VerifyWebAuthnDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "WebAuthn yanıtı gereklidir.")]
        public required string AssertionResponseJson { get; set; }
    }

    public class BindDeviceDto
    {
        [Required(ErrorMessage = "Cihaz fingerprint gereklidir.")]
        public required string Fingerprint { get; set; }

        public string? DeviceName { get; set; }

        public string? DPoPKeyThumbprint { get; set; }

        public bool? IsHardwareBacked { get; set; }

        [StringLength(32)]
        public string? SecurityLevel { get; set; }

        [StringLength(32)]
        public string? AttestationFormat { get; set; }

        public string? AttestationPayload { get; set; }

        [StringLength(128)]
        public string? AttestationKeyId { get; set; }

        [StringLength(128)]
        public string? AttestationChallenge { get; set; }

        [StringLength(100)]
        public string? DeviceModel { get; set; }

        [StringLength(50)]
        public string? OsVersion { get; set; }

        [StringLength(50)]
        public string? Brand { get; set; }
    }

    public sealed record WebAuthnDeviceMetadata(
        string? DeviceModel = null,
        string? OsVersion = null,
        string? Brand = null,
        bool? IsHardwareBacked = null,
        string? SecurityLevel = null);

    public class RegisterDeviceDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "WebAuthn yanıtı gereklidir.")]
        public required string AttestationResponseJson { get; set; }

        [StringLength(200)]
        public string? DeviceName { get; set; }
    }

    public class ResetCredentialDto
    {
        [StringLength(500)]
        public string? Reason { get; set; }
    }


    public class CreateDeviceChangeRequestDto
    {
        public string? NewDeviceFingerprint { get; set; }

        [StringLength(200)]
        public string? NewDeviceName { get; set; }

        [Required(ErrorMessage = "Değişiklik sebebi gereklidir.")]
        [StringLength(1000, MinimumLength = 10, ErrorMessage = "Sebep en az 10, en fazla 1000 karakter olmalıdır.")]
        public required string Reason { get; set; }

        public List<int>? FileIds { get; set; }
    }

    public class MyDeviceDto
    {
        public int Id { get; set; }
        public string Source { get; set; } = string.Empty;
        public string? DeviceName { get; set; }
        public string? Platform { get; set; }
        public DateTime RegisteredAt { get; set; }
        public DateTime LastSeenAt { get; set; }
        public string? UserAgent { get; set; }
        public bool? IsHardwareBacked { get; set; }
        public string? SecurityLevel { get; set; }

        public string? DeviceModel { get; set; }

        public string? OsVersion { get; set; }

        public string? Brand { get; set; }
    }

    public class DeviceChangeRequestFileDto
    {
        public int Id { get; set; }
        public string OriginalFileName { get; set; } = string.Empty;
        public string ContentType { get; set; } = string.Empty;
        public long FileSize { get; set; }
        public DateTime UploadedAt { get; set; }
    }

    public class DeviceChangeRequestDto
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string? StudentName { get; set; }
        public string? StudentNumber { get; set; }
        public string? StudentEmail { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }

        public int? StudentDepartmentId { get; set; }

        public int? StudentFacultyId { get; set; }
        
        public string? OldDeviceHashSuffix { get; set; }
        
        public string? NewDeviceHashSuffix { get; set; }
        
        public string? NewDeviceName { get; set; }
        public string? Reason { get; set; }
        public DateTime RequestedAt { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? ProcessedAt { get; set; }
        public string? ProcessedByName { get; set; }
        public string? AdminNotes { get; set; }
        public string? RequestedFromIp { get; set; }

        public string? OldDevicePlatform { get; set; }

        public string? NewDevicePlatform { get; set; }

        public string? OldDeviceName { get; set; }

        public DateTime? OldDeviceLastSeenAt { get; set; }

        public List<DeviceChangeRequestFileDto> Files { get; set; } = new();
    }

    public class DeviceChangeRequestListDto
    {
        public List<DeviceChangeRequestDto> Requests { get; set; } = new();
        public int TotalCount { get; set; }
        public int PendingCount { get; set; }
    }

    public class ApproveDeviceChangeDto
    {
        [StringLength(1000)]
        public string? AdminNotes { get; set; }
    }

    public class RejectDeviceChangeDto
    {
        [Required(ErrorMessage = "Ret sebebi gereklidir.")]
        [StringLength(1000, MinimumLength = 10, ErrorMessage = "Sebep en az 10, en fazla 1000 karakter olmalıdır.")]
        public required string Reason { get; set; }

        [StringLength(1000)]
        public string? AdminNotes { get; set; }
    }


    public class StudentDeviceDto
    {
        public int Id { get; set; }
        public int UserId { get; set; }

        public string? DeviceHashSuffix { get; set; }

        public string? DeviceName { get; set; }
        public DateTime RegisteredAt { get; set; }
        public DateTime LastUsedAt { get; set; }
        public bool IsActive { get; set; }
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivatedByName { get; set; }
        public string? DeactivationReason { get; set; }

        public string? Platform { get; set; }

        public bool IsHardwareBacked { get; set; }

        public string? SecurityLevel { get; set; }

        public string? DeviceModel { get; set; }

        public string? OsVersion { get; set; }

        public string? Brand { get; set; }
    }

    public class StudentDeviceListDto
    {
        public int StudentId { get; set; }
        public string? StudentName { get; set; }
        public string? StudentNumber { get; set; }
        public List<StudentDeviceDto> Devices { get; set; } = new();
        public StudentDeviceDto? ActiveDevice { get; set; }
        public int TotalCount { get; set; }
    }

    public class DeactivateDeviceDto
    {
        [Required(ErrorMessage = "Deaktivasyon sebebi gereklidir.")]
        [StringLength(500, MinimumLength = 10)]
        public required string Reason { get; set; }

        [StringLength(32)]
        public string Source { get; set; } = "student_device";
    }


    public class DeviceAuditLogDto
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public string? UserName { get; set; }
        public string? UserEmail { get; set; }
        public string Action { get; set; } = string.Empty;
        public string? Details { get; set; }
        public string? IpAddress { get; set; }
        public string? Endpoint { get; set; }
        public bool IsSuccess { get; set; }
        public string? ErrorMessage { get; set; }
        public DateTime CreatedAt { get; set; }
        
        public string? DeviceHashSuffix { get; set; }
    }

    public class DeviceStatsDto
    {
        public int TotalDevices { get; set; }
        
        public int ActiveDevices { get; set; }
        
        public int PendingRequests { get; set; }
        
        public int RequestsLast24Hours { get; set; }
        
        public int MismatchesLast24Hours { get; set; }
        
        public int ApprovedLast7Days { get; set; }
        
        public int RejectedLast7Days { get; set; }
    }

    public class DepartmentDeviceStatsDto
    {
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int TotalStudents { get; set; }
        public int StudentsWithDevice { get; set; }
        public int PendingRequests { get; set; }
        public int MismatchesLast24Hours { get; set; }
    }


    public class DeviceChangeSendCodeDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }
    }

    public class DeviceChangeVerifyCodeDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Doğrulama kodu gereklidir.")]
        [StringLength(6, MinimumLength = 6, ErrorMessage = "Doğrulama kodu 6 haneli olmalıdır.")]
        public required string VerificationCode { get; set; }
    }

    public class DeviceChangeVerifyResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? VerifiedToken { get; set; }
        public string? Email { get; set; }
        public DeviceChangeQuotaDto? Quota { get; set; }
    }

    public class DeviceChangeQuotaDto
    {
        public int RequestsThisSemester { get; set; }
        public int MaxRequestsPerSemester { get; set; }
        public int Remaining { get; set; }
        public bool CanCreateRequest { get; set; }
        public string? CurrentSemesterName { get; set; }
    }

    public class DeviceChangeSubmitDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Doğrulama tokeni gereklidir.")]
        public required string VerifiedToken { get; set; }

        [Required(ErrorMessage = "Değişiklik sebebi gereklidir.")]
        [StringLength(1000, MinimumLength = 10, ErrorMessage = "Sebep en az 10, en fazla 1000 karakter olmalıdır.")]
        public required string Reason { get; set; }

        public List<int>? FileIds { get; set; }
    }

    public class DeviceChangeSubmitResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public int? RequestId { get; set; }
    }


    public class PaginationParams
    {
        private int _page = 1;
        private int _pageSize = 20;

        public int Page
        {
            get => _page;
            set => _page = value < 1 ? 1 : value;
        }

        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = value > 100 ? 100 : (value < 1 ? 1 : value);
        }

        public int Skip => (Page - 1) * PageSize;
    }

    public class AuditLogFilterParams : PaginationParams
    {
        public int? UserId { get; set; }
        public string? Action { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool? IsSuccess { get; set; }
    }

    public class AuditLogFilterDto : PaginationParams
    {
        public int? UserId { get; set; }
        public int? DepartmentId { get; set; }
        public int? FacultyId { get; set; }
        public string? Action { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool? IsSuccess { get; set; }
        public string? SearchTerm { get; set; }
        public string? Category { get; set; }
    }


    public class AuditLogSummaryDto
    {
        public int TotalLogs { get; set; }
        public int TodayLogs { get; set; }
        public int SuccessCount { get; set; }
        public int FailureCount { get; set; }
        public int DeviceActions { get; set; }
        public int CourseActions { get; set; }
        public int AttendanceActions { get; set; }
        public int UserActions { get; set; }
    }


    public class StudentDeviceOverviewDto
    {
        public int UserId { get; set; }
        public string? FullName { get; set; }
        public string? StudentNumber { get; set; }
        public string? Email { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public bool HasActiveCredential { get; set; }

        public int? CredentialId { get; set; }
        public string? DeviceName { get; set; }
        public DateTime? RegisteredAt { get; set; }
        public DateTime? LastUsedAt { get; set; }
        public Guid? AaGuid { get; set; }
        public bool? BackupEligible { get; set; }
        public bool? BackupState { get; set; }

        public string? DPoPThumbprintSuffix { get; set; }

        public string? RegisteredFromIp { get; set; }
        public string? UserAgent { get; set; }

        public string? Platform { get; set; }

        public bool? IsHardwareBacked { get; set; }

        public string? SecurityLevel { get; set; }

        public string? DeviceModel { get; set; }

        public string? OsVersion { get; set; }

        public string? Brand { get; set; }
    }

    public class StudentDeviceOverviewListDto
    {
        public List<StudentDeviceOverviewDto> Students { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
    }


    public class StudentDeviceItemDto
    {
        public int CredentialId { get; set; }
        public string Source { get; set; } = "webauthn";
        public string? DeviceName { get; set; }
        public string? Platform { get; set; }
        public DateTime? RegisteredAt { get; set; }
        public DateTime? LastUsedAt { get; set; }
        public string? RegisteredFromIp { get; set; }
        public string? UserAgent { get; set; }
        public string? DpopThumbprintSuffix { get; set; }

        public Guid? AaGuid { get; set; }
        public bool? BackupEligible { get; set; }
        public bool? BackupState { get; set; }
        public string? Transports { get; set; }
        public long? SignCount { get; set; }
        public string? AttestationFormat { get; set; }

        public bool? IsHardwareBacked { get; set; }
        public string? SecurityLevel { get; set; }
        public string? DeviceModel { get; set; }
        public string? OsVersion { get; set; }
        public string? Brand { get; set; }

        public string? DeviceHashSuffix { get; set; }
    }

    public class StudentDeviceGroupDto
    {
        public int UserId { get; set; }
        public string? FullName { get; set; }
        public string? StudentNumber { get; set; }
        public string? Email { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public bool HasActiveCredential { get; set; }
        public List<StudentDeviceItemDto> Devices { get; set; } = new();
    }

    public class StudentDeviceGroupListDto
    {
        public List<StudentDeviceGroupDto> Students { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
    }
}
