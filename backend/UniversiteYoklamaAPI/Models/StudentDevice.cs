using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Öğrenci cihaz kaydı.
    /// Her öğrencinin sadece bir aktif cihazı olabilir.
    /// Cihaz değişikliği admin onayı gerektirir.
    /// GÜVENLİK: Ham fingerprint asla saklanmaz - sadece SHA256 hash!
    /// </summary>
    public class StudentDevice
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Cihazın sahibi olan öğrenci
        /// </summary>
        [Required]
        public int UserId { get; set; }

        /// <summary>
        /// SHA256 + Base64 ile hashlenmiş cihaz parmak izi.
        /// Ham fingerprint asla saklanmaz - KVKK/GDPR uyumlu.
        /// Format: BASE64(SHA256(salt + ":" + fingerprint))
        /// </summary>
        [Required]
        [StringLength(256)]
        public required string DeviceHash { get; set; }

        /// <summary>
        /// Kullanıcı tarafından verilen cihaz ismi (opsiyonel)
        /// Örn: "Kişisel Laptop", "Ev Bilgisayarı"
        /// </summary>
        [StringLength(200)]
        public string? DeviceName { get; set; }

        /// <summary>
        /// Tarayıcı/cihaz User-Agent bilgisi (debug ve analiz için)
        /// </summary>
        [StringLength(500)]
        public string? UserAgent { get; set; }

        /// <summary>
        /// Cihazın ilk kayıt tarihi
        /// </summary>
        [Required]
        public DateTime RegisteredAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Son başarılı giriş tarihi
        /// </summary>
        [Required]
        public DateTime LastUsedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Cihaz aktif mi? Sadece bir cihaz aktif olabilir.
        /// </summary>
        [Required]
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Kayıt sırasındaki IP adresi (audit için)
        /// </summary>
        [StringLength(45)] // IPv6 desteği
        public string? RegisteredFromIp { get; set; }

        /// <summary>
        /// Cihaz deaktive edildiği tarih
        /// </summary>
        public DateTime? DeactivatedAt { get; set; }

        /// <summary>
        /// Cihazı deaktive eden admin (varsa)
        /// </summary>
        public int? DeactivatedBy { get; set; }

        /// <summary>
        /// Deaktivasyon sebebi
        /// </summary>
        [StringLength(500)]
        public string? DeactivationReason { get; set; }

        // Navigation Properties
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [ForeignKey("DeactivatedBy")]
        public virtual User? Deactivator { get; set; }
    }
}