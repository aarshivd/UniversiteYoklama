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

        // ✅ Task 4: QR Code işlemleri
        public const string QrCodeRefreshed = "QR_CODE_REFRESHED";
        public const string QrCodeExpired = "QR_CODE_EXPIRED";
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