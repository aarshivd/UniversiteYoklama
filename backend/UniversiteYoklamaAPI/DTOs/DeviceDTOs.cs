using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    // ==================== Hata Kodları ====================
    
    /// <summary>
    /// Cihaz işlemleri hata kodları
    /// Frontend bu kodlara göre uygun UI gösterebilir
    /// </summary>
    public static class DeviceErrorCodes
    {
        /// <summary>Cihaz bilgisi zorunlu (öğrenci login)</summary>
        public const string DeviceRequired = "DEVICE_REQUIRED";
        
        /// <summary>Cihaz uyuşmazlığı - farklı cihazdan giriş denemesi</summary>
        public const string DeviceMismatch = "DEVICE_MISMATCH";
        
        /// <summary>Aktif cihaz bulunamadı</summary>
        public const string NoActiveDevice = "NO_ACTIVE_DEVICE";
        
        /// <summary>Token iptal edilmiş (cihaz değişikliği sonrası)</summary>
        public const string TokenRevoked = "TOKEN_REVOKED";
        
        /// <summary>Token versiyonu uyuşmazlığı</summary>
        public const string TokenVersionMismatch = "TOKEN_VERSION_MISMATCH";
        
        /// <summary>Bekleyen talep zaten mevcut</summary>
        public const string PendingRequestExists = "PENDING_REQUEST_EXISTS";
        
        /// <summary>Aylık talep limiti aşıldı</summary>
        public const string RateLimitExceeded = "RATE_LIMIT_EXCEEDED";
        
        /// <summary>Yetkisiz erişim</summary>
        public const string Unauthorized = "UNAUTHORIZED";
    }

    // ==================== Login DTOs ====================

    /// <summary>
    /// WebAuthn-zorunlu login yanıtı
    /// Öğrenciler: E-posta+şifre doğru → WebAuthn assertion/registration options döner
    /// Öğretmen/Admin: E-posta+şifre doğru → Doğrudan JWT döner
    /// </summary>
    public class AuthResponseWithDeviceDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? Token { get; set; }
        public UserDto? User { get; set; }

        /// <summary>WebAuthn doğrulama/kayıt gerekiyor mu? (Sadece öğrenciler)</summary>
        public bool WebAuthnRequired { get; set; } = false;

        /// <summary>Kullanıcının kayıtlı WebAuthn credential'ı var mı?</summary>
        public bool WebAuthnRegistered { get; set; } = false;

        /// <summary>WebAuthn assertion options JSON (credential varsa)</summary>
        public string? AssertionOptionsJson { get; set; }

        /// <summary>WebAuthn registration options JSON (credential yoksa)</summary>
        public string? RegistrationOptionsJson { get; set; }

        /// <summary>
        /// İlk giriş şifre değişim zorunluluğu.
        /// true ise frontend kullanıcıyı şifre değiştirme sayfasına yönlendirmeli.
        /// </summary>
        public bool ForcePasswordChange { get; set; } = false;
    }

    /// <summary>
    /// WebAuthn assertion doğrulama isteği
    /// POST /api/auth/verify-webauthn
    /// </summary>
    public class VerifyWebAuthnDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "WebAuthn yanıtı gereklidir.")]
        public required string AssertionResponseJson { get; set; }
    }

    /// <summary>
    /// WebAuthn yeni cihaz kaydı isteği (login akışı sırasında)
    /// POST /api/auth/register-device
    /// </summary>
    public class RegisterDeviceDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "WebAuthn yanıtı gereklidir.")]
        public required string AttestationResponseJson { get; set; }

        /// <summary>Kullanıcının cihaza verdiği isim (opsiyonel)</summary>
        [StringLength(200)]
        public string? DeviceName { get; set; }
    }

    /// <summary>
    /// Admin credential reset isteği
    /// POST /api/admin/devices/students/{studentId}/reset-credential
    /// </summary>
    public class ResetCredentialDto
    {
        /// <summary>Reset sebebi (opsiyonel)</summary>
        [StringLength(500)]
        public string? Reason { get; set; }
    }

    // ==================== Device Change Request DTOs ====================

    /// <summary>
    /// Cihaz değişiklik talebi oluşturma isteği
    /// </summary>
    public class CreateDeviceChangeRequestDto
    {
        /// <summary>
        /// Yeni cihazın fingerprint'i (opsiyonel — WebAuthn mimarisinde
        /// yeni cihaz onay sonrası biyometrik kayıt ile kaydedilir)
        /// </summary>
        public string? NewDeviceFingerprint { get; set; }

        /// <summary>
        /// Yeni cihaza verilecek isim (opsiyonel)
        /// </summary>
        [StringLength(200)]
        public string? NewDeviceName { get; set; }

        /// <summary>
        /// Değişiklik sebebi
        /// </summary>
        [Required(ErrorMessage = "Değişiklik sebebi gereklidir.")]
        [StringLength(1000, MinimumLength = 10, ErrorMessage = "Sebep en az 10, en fazla 1000 karakter olmalıdır.")]
        public required string Reason { get; set; }
    }

    /// <summary>
    /// Cihaz değişiklik talebi detayı
    /// </summary>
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

        /// <summary>Öğrencinin bölüm ID'si (admin erişim kontrolü için)</summary>
        public int? StudentDepartmentId { get; set; }

        /// <summary>Öğrencinin fakülte ID'si (admin erişim kontrolü için)</summary>
        public int? StudentFacultyId { get; set; }
        
        /// <summary>Eski cihaz hash suffix (güvenlik için sadece son 8 karakter)</summary>
        public string? OldDeviceHashSuffix { get; set; }
        
        /// <summary>Yeni cihaz hash suffix (güvenlik için sadece son 8 karakter)</summary>
        public string? NewDeviceHashSuffix { get; set; }
        
        public string? NewDeviceName { get; set; }
        public string? Reason { get; set; }
        public DateTime RequestedAt { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? ProcessedAt { get; set; }
        public string? ProcessedByName { get; set; }
        public string? AdminNotes { get; set; }
        public string? RequestedFromIp { get; set; }
    }

    /// <summary>
    /// Cihaz değişiklik talepleri listesi
    /// </summary>
    public class DeviceChangeRequestListDto
    {
        public List<DeviceChangeRequestDto> Requests { get; set; } = new();
        public int TotalCount { get; set; }
        public int PendingCount { get; set; }
    }

    /// <summary>
    /// Cihaz değişiklik talebi onay isteği
    /// </summary>
    public class ApproveDeviceChangeDto
    {
        /// <summary>Admin notları (opsiyonel)</summary>
        [StringLength(1000)]
        public string? AdminNotes { get; set; }
    }

    /// <summary>
    /// Cihaz değişiklik talebi ret isteği
    /// </summary>
    public class RejectDeviceChangeDto
    {
        /// <summary>Ret sebebi (zorunlu)</summary>
        [Required(ErrorMessage = "Ret sebebi gereklidir.")]
        [StringLength(1000, MinimumLength = 10, ErrorMessage = "Sebep en az 10, en fazla 1000 karakter olmalıdır.")]
        public required string Reason { get; set; }

        /// <summary>Admin notları (opsiyonel)</summary>
        [StringLength(1000)]
        public string? AdminNotes { get; set; }
    }

    // ==================== Student Device DTOs ====================

    /// <summary>
    /// Öğrenci cihaz bilgisi
    /// </summary>
    public class StudentDeviceDto
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        
        /// <summary>Cihaz hash suffix (güvenlik için sadece son 8 karakter)</summary>
        public string? DeviceHashSuffix { get; set; }
        
        public string? DeviceName { get; set; }
        public DateTime RegisteredAt { get; set; }
        public DateTime LastUsedAt { get; set; }
        public bool IsActive { get; set; }
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivatedByName { get; set; }
        public string? DeactivationReason { get; set; }
    }

    /// <summary>
    /// Öğrenci cihaz listesi
    /// </summary>
    public class StudentDeviceListDto
    {
        public int StudentId { get; set; }
        public string? StudentName { get; set; }
        public string? StudentNumber { get; set; }
        public List<StudentDeviceDto> Devices { get; set; } = new();
        public StudentDeviceDto? ActiveDevice { get; set; }
        public int TotalCount { get; set; }
    }

    /// <summary>
    /// Cihaz deaktive etme isteği
    /// </summary>
    public class DeactivateDeviceDto
    {
        /// <summary>Deaktivasyon sebebi</summary>
        [Required(ErrorMessage = "Deaktivasyon sebebi gereklidir.")]
        [StringLength(500, MinimumLength = 10)]
        public required string Reason { get; set; }
    }

    // ==================== Audit & Stats DTOs ====================

    /// <summary>
    /// Cihaz audit log kaydı
    /// </summary>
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
        
        /// <summary>Cihaz hash suffix (güvenlik için sadece son 8 karakter)</summary>
        public string? DeviceHashSuffix { get; set; }
    }

    /// <summary>
    /// Cihaz istatistikleri
    /// </summary>
    public class DeviceStatsDto
    {
        /// <summary>Toplam kayıtlı cihaz sayısı</summary>
        public int TotalDevices { get; set; }
        
        /// <summary>Aktif cihaz sayısı</summary>
        public int ActiveDevices { get; set; }
        
        /// <summary>Bekleyen değişiklik talebi sayısı</summary>
        public int PendingRequests { get; set; }
        
        /// <summary>Son 24 saatteki değişiklik talebi sayısı</summary>
        public int RequestsLast24Hours { get; set; }
        
        /// <summary>Son 24 saatteki cihaz uyuşmazlığı sayısı</summary>
        public int MismatchesLast24Hours { get; set; }
        
        /// <summary>Son 7 gündeki onaylanan talep sayısı</summary>
        public int ApprovedLast7Days { get; set; }
        
        /// <summary>Son 7 gündeki reddedilen talep sayısı</summary>
        public int RejectedLast7Days { get; set; }
    }

    /// <summary>
    /// Bölüm bazlı cihaz istatistikleri
    /// </summary>
    public class DepartmentDeviceStatsDto
    {
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int TotalStudents { get; set; }
        public int StudentsWithDevice { get; set; }
        public int PendingRequests { get; set; }
        public int MismatchesLast24Hours { get; set; }
    }

    // ==================== Unauthenticated Device Change DTOs ====================

    /// <summary>
    /// Step 1: Email gönder - öğrenci email'ini doğrula ve OTP gönder
    /// Endpoint: POST /api/auth/device-change/send-code
    /// </summary>
    public class DeviceChangeSendCodeDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }
    }

    /// <summary>
    /// Step 2: OTP doğrula - kod kontrolü yap, verified token dön
    /// Endpoint: POST /api/auth/device-change/verify-code
    /// </summary>
    public class DeviceChangeVerifyCodeDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Doğrulama kodu gereklidir.")]
        [StringLength(6, MinimumLength = 6, ErrorMessage = "Doğrulama kodu 6 haneli olmalıdır.")]
        public required string VerificationCode { get; set; }
    }

    /// <summary>
    /// Step 2 Response: Verified token döner
    /// </summary>
    public class DeviceChangeVerifyResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? VerifiedToken { get; set; }
        public string? Email { get; set; }
    }

    /// <summary>
    /// Step 3: Talep oluştur - token + sebep + opsiyonel belge ile
    /// Endpoint: POST /api/auth/device-change/submit (multipart/form-data)
    /// WebAuthn: NewDeviceFingerprint artık gerekli değil — yeni cihaz onay sonrası kaydedilir
    /// </summary>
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
    }

    /// <summary>
    /// Step 3 Response
    /// </summary>
    public class DeviceChangeSubmitResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public int? RequestId { get; set; }
    }

    // ==================== Pagination DTOs ====================

    /// <summary>
    /// Sayfalama parametreleri
    /// </summary>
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

    /// <summary>
    /// Audit log filtreleme parametreleri
    /// </summary>
    public class AuditLogFilterParams : PaginationParams
    {
        public int? UserId { get; set; }
        public string? Action { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool? IsSuccess { get; set; }
    }

    /// <summary>
    /// Cihaz audit log filtreleme parametreleri (Admin paneli için)
    /// </summary>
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

    // ==================== Audit Log Summary DTO ====================

    /// <summary>
    /// Audit log özet istatistikleri
    /// </summary>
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

    // ==================== Student Device Overview DTOs ====================

    /// <summary>
    /// Öğrenci cihaz özet bilgisi (admin tablosu satırı)
    /// WebAuthn credential bilgisiyle birlikte
    /// </summary>
    public class StudentDeviceOverviewDto
    {
        public int UserId { get; set; }
        public string? FullName { get; set; }
        public string? StudentNumber { get; set; }
        public string? Email { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public bool HasActiveCredential { get; set; }

        // Aktif credential bilgileri (varsa)
        public int? CredentialId { get; set; }
        public string? DeviceName { get; set; }
        public DateTime? RegisteredAt { get; set; }
        public DateTime? LastUsedAt { get; set; }
        public Guid? AaGuid { get; set; }
        public bool? BackupEligible { get; set; }
        public bool? BackupState { get; set; }

        /// <summary>DPoP thumbprint son 8 karakter (güvenlik için)</summary>
        public string? DPoPThumbprintSuffix { get; set; }

        public string? RegisteredFromIp { get; set; }
        public string? UserAgent { get; set; }
    }

    /// <summary>
    /// Öğrenci cihaz özet listesi (paginated)
    /// </summary>
    public class StudentDeviceOverviewListDto
    {
        public List<StudentDeviceOverviewDto> Students { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
    }
}