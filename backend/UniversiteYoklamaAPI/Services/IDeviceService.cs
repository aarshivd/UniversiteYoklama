using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Cihaz yönetimi servis arayüzü
    /// </summary>
    public interface IDeviceService
    {
        // ==================== Hashing & Validation ====================
        
        /// <summary>
        /// Fingerprint'i güvenli şekilde hash'ler
        /// Format: BASE64(SHA256(salt + ":" + fingerprint))
        /// </summary>
        string HashFingerprint(string fingerprint);
        
        /// <summary>
        /// Fingerprint'in saklanan hash ile eşleşip eşleşmediğini kontrol eder
        /// Constant-time comparison kullanır (timing attack koruması)
        /// </summary>
        bool VerifyDeviceHash(string fingerprint, string storedHash);

        // ==================== Device Registration & Lookup ====================
        
        /// <summary>
        /// Öğrencinin aktif cihazını getirir
        /// </summary>
        Task<StudentDevice?> GetActiveDeviceAsync(int userId);
        
        /// <summary>
        /// Öğrencinin tüm cihazlarını getirir (aktif ve pasif)
        /// </summary>
        Task<List<StudentDevice>> GetUserDevicesAsync(int userId);
        
        /// <summary>
        /// Yeni cihaz kaydeder (ilk login veya cihaz değişikliği sonrası)
        /// </summary>
        Task<StudentDevice> RegisterDeviceAsync(int userId, string fingerprint, string? deviceName, string? userAgent, string? ipAddress);
        
        /// <summary>
        /// Cihazın son kullanım tarihini günceller
        /// </summary>
        Task UpdateLastUsedAsync(int deviceId);

        // ==================== Device Change Requests ====================
        
        /// <summary>
        /// Yeni cihaz değişiklik talebi oluşturur
        /// WebAuthn mimarisinde fingerprint opsiyoneldir (onay sonrası biyometrik kayıt yapılır)
        /// </summary>
        Task<DeviceChangeRequest> CreateChangeRequestAsync(int userId, string? newFingerprint, string? newDeviceName, string reason, string? ipAddress, string? userAgent);
        
        /// <summary>
        /// Öğrencinin bekleyen talebini getirir
        /// </summary>
        Task<DeviceChangeRequest?> GetPendingChangeRequestAsync(int userId);

        /// <summary>
        /// Öğrencinin tüm cihaz değişiklik taleplerini getirir (geçmiş dahil)
        /// </summary>
        Task<List<DeviceChangeRequestDto>> GetUserRequestHistoryAsync(int userId, int page = 1, int pageSize = 10);
        
        /// <summary>
        /// Cihaz değişiklik talebini onaylar
        /// </summary>
        Task<bool> ApproveChangeRequestAsync(int requestId, int adminId, string? adminNotes, string? ipAddress = null, string? userAgent = null);

        /// <summary>
        /// Cihaz değişiklik talebini reddeder
        /// </summary>
        Task<bool> RejectChangeRequestAsync(int requestId, int adminId, string reason, string? adminNotes = null, string? ipAddress = null, string? userAgent = null);
        
        /// <summary>
        /// Öğrenci kendi talebini iptal eder
        /// </summary>
        Task<bool> CancelChangeRequestAsync(int requestId, int userId);
        
        /// <summary>
        /// Süresi dolmuş talepleri expire eder (background job için)
        /// </summary>
        Task<int> ExpireOldRequestsAsync();

        // ==================== Admin Operations ====================
        
        /// <summary>
        /// Bölüme göre bekleyen talepleri getirir (Admin)
        /// </summary>
        Task<DeviceChangeRequestListDto> GetPendingRequestsByDepartmentAsync(int departmentId, int page, int pageSize);
        
        /// <summary>
        /// Fakülteye göre bekleyen talepleri getirir (SuperAdmin)
        /// </summary>
        Task<DeviceChangeRequestListDto> GetPendingRequestsByFacultyAsync(int facultyId, int page, int pageSize);
        
        /// <summary>
        /// Tüm bekleyen talepleri getirir (AlfaAdmin)
        /// </summary>
        Task<DeviceChangeRequestListDto> GetAllPendingRequestsAsync(int page, int pageSize);
        
        /// <summary>
        /// Talep detayını getirir
        /// </summary>
        Task<DeviceChangeRequestDto?> GetChangeRequestByIdAsync(int requestId);

        /// <summary>
        /// Admin tarafından öğrenci cihazlarını görüntüleme
        /// </summary>
        Task<StudentDeviceListDto?> GetStudentDevicesForAdminAsync(int studentId, int adminId);

        /// <summary>
        /// Öğrenci cihazlarını getirir (Admin için)
        /// </summary>
        Task<StudentDeviceListDto> GetStudentDevicesAsync(int studentId);

        /// <summary>
        /// Admin'in öğrenciye erişim yetkisi var mı kontrol eder
        /// </summary>
        Task<bool> CanAdminAccessStudentAsync(int studentId, string role, int? departmentId, int? facultyId);

        /// <summary>
        /// Cihazı zorla deaktive eder (Admin)
        /// </summary>
        Task<bool> DeactivateDeviceAsync(int deviceId, int adminId, string reason);

        /// <summary>
        /// Admin tarafından cihazı deaktive eder (daha detaylı parametrelerle)
        /// </summary>
        Task<bool> DeactivateDeviceByAdminAsync(int deviceId, int studentId, int adminId, string reason, string? ipAddress = null, string? userAgent = null);

        /// <summary>
        /// Eski pasif cihazları temizler (background job için)
        /// </summary>
        Task<int> PurgeOldInactiveDevicesAsync(int monthsOld = 6);

        // ==================== Token Version Management ====================
        
        /// <summary>
        /// Kullanıcının token versiyonunu artırır (tüm tokenları geçersiz kılar)
        /// </summary>
        Task IncrementTokenVersionAsync(int userId);
        
        /// <summary>
        /// Token versiyonunu doğrular
        /// </summary>
        Task<bool> ValidateTokenVersionAsync(int userId, int tokenVersion);

        // ==================== Rate Limiting ====================
        
        /// <summary>
        /// Aylık cihaz değişiklik talebi sayısını getirir
        /// </summary>
        Task<int> GetMonthlyChangeRequestCountAsync(int userId);
        
        /// <summary>
        /// Yeni talep oluşturulabilir mi kontrol eder
        /// </summary>
        Task<bool> CanCreateChangeRequestAsync(int userId, int maxPerMonth = 2);

        // ==================== Statistics ====================

        /// <summary>
        /// Cihaz istatistiklerini getirir
        /// </summary>
        Task<DeviceStatsDto> GetDeviceStatsAsync(int? departmentId = null, int? facultyId = null);

        /// <summary>
        /// Sistem geneli cihaz istatistiklerini getirir (AlfaAdmin)
        /// </summary>
        Task<DeviceStatsDto> GetSystemWideDeviceStatsAsync();

        /// <summary>
        /// Fakülte bazlı cihaz istatistiklerini getirir (SuperAdmin)
        /// </summary>
        Task<DeviceStatsDto> GetFacultyDeviceStatsAsync(int facultyId);

        /// <summary>
        /// Bölüm bazlı cihaz istatistiklerini getirir (Admin)
        /// </summary>
        Task<DeviceStatsDto> GetDepartmentDeviceStatsAsync(int departmentId);

        /// <summary>
        /// Bölüm bazlı istatistikleri getirir
        /// </summary>
        Task<List<DepartmentDeviceStatsDto>> GetDepartmentStatsAsync(int? facultyId = null);

        /// <summary>
        /// Tüm bölümlerin cihaz istatistiklerini getirir (AlfaAdmin)
        /// </summary>
        Task<List<DepartmentDeviceStatsDto>> GetAllDepartmentDeviceStatsAsync();

        /// <summary>
        /// Fakülte bölümlerinin cihaz istatistiklerini getirir (SuperAdmin)
        /// </summary>
        Task<List<DepartmentDeviceStatsDto>> GetFacultyDepartmentDeviceStatsAsync(int facultyId);

        // ==================== Audit Logging ====================
        
        /// <summary>
        /// Audit log kaydı oluşturur
        /// GÜVENLİK: Ham fingerprint asla loglanmaz!
        /// </summary>
        Task LogAuditAsync(string action, int? userId, string? details, string? ipAddress, string? userAgent, string? endpoint, bool isSuccess, string? errorMessage = null, string? deviceHash = null);
        
        /// <summary>
        /// Audit logları getirir
        /// </summary>
        Task<List<DeviceAuditLogDto>> GetAuditLogsAsync(AuditLogFilterParams filterParams);

        /// <summary>
        /// Cihaz audit loglarını getirir (Admin paneli için - filtreleme desteği ile)
        /// </summary>
        Task<List<DeviceAuditLogDto>> GetDeviceAuditLogsAsync(AuditLogFilterDto filter);

        // ==================== Student Device Overview ====================

        /// <summary>
        /// Tüm öğrencileri WebAuthn credential durumlarıyla birlikte listeler (Admin paneli)
        /// Role-bazlı filtreleme: Admin→bölüm, SuperAdmin→fakülte, AlfaAdmin→tüm sistem
        /// </summary>
        Task<StudentDeviceOverviewListDto> GetStudentsWithDeviceOverviewAsync(
            string? search, bool? hasDevice, int? departmentId, int? facultyId,
            string role, int page, int pageSize);
    }
}