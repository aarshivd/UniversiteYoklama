using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Cihaz değişiklik talebi status değerleri
    /// </summary>
    public static class DeviceChangeStatus
    {
        public const string Pending = "Pending";
        public const string Approved = "Approved";
        public const string Rejected = "Rejected";
        public const string Expired = "Expired";
        public const string Cancelled = "Cancelled";
    }

    /// <summary>
    /// Öğrenci cihaz değişiklik talebi.
    /// Farklı cihazdan giriş yapılmak istendiğinde oluşturulur.
    /// Admin onayı gerektirir.
    /// </summary>
    public class DeviceChangeRequest
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Talebi oluşturan öğrenci
        /// </summary>
        [Required]
        public int UserId { get; set; }

        /// <summary>
        /// Eski cihazın hash değeri (WebAuthn sonrası opsiyonel)
        /// </summary>
        [StringLength(256)]
        public string? OldDeviceHash { get; set; }

        /// <summary>
        /// Yeni cihazın hash değeri (WebAuthn sonrası opsiyonel)
        /// </summary>
        [StringLength(256)]
        public string? NewDeviceHash { get; set; }

        /// <summary>
        /// Yeni cihaza verilen isim (opsiyonel)
        /// </summary>
        [StringLength(200)]
        public string? NewDeviceName { get; set; }

        /// <summary>
        /// Değişiklik sebebi (öğrenci tarafından girilir)
        /// </summary>
        [StringLength(1000)]
        public string? Reason { get; set; }

        /// <summary>
        /// Talep tarihi
        /// </summary>
        [Required]
        public DateTime RequestedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Talep durumu: Pending, Approved, Rejected, Expired, Cancelled
        /// </summary>
        [Required]
        [StringLength(20)]
        public string Status { get; set; } = DeviceChangeStatus.Pending;

        /// <summary>
        /// İşlem tarihi (onay/ret/iptal)
        /// </summary>
        public DateTime? ProcessedAt { get; set; }

        /// <summary>
        /// İşlemi yapan admin ID
        /// </summary>
        public int? ProcessedBy { get; set; }

        /// <summary>
        /// Admin notları
        /// </summary>
        [StringLength(1000)]
        public string? AdminNotes { get; set; }

        /// <summary>
        /// Talebin yapıldığı IP adresi
        /// </summary>
        [StringLength(45)]
        public string? RequestedFromIp { get; set; }

        /// <summary>
        /// Talebin yapıldığı User-Agent
        /// </summary>
        [StringLength(500)]
        public string? RequestedUserAgent { get; set; }

        /// <summary>
        /// E-posta onay token'ı (tek kullanımlık, 10 dk geçerli)
        /// </summary>
        [StringLength(128)]
        public string? ApprovalToken { get; set; }

        /// <summary>
        /// Token son geçerlilik tarihi
        /// </summary>
        public DateTime? ApprovalTokenExpiry { get; set; }

        /// <summary>
        /// Token kullanıldı mı?
        /// </summary>
        public bool ApprovalTokenUsed { get; set; } = false;

        /// <summary>
        /// Yüklenen belge dosya yolu (opsiyonel)
        /// </summary>
        [StringLength(500)]
        public string? DocumentPath { get; set; }

        // Navigation Properties
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [ForeignKey("ProcessedBy")]
        public virtual User? Processor { get; set; }
    }
}