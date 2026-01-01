using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Öğrenci mazeret bildirimi modeli
    /// Bir öğrenci, başarısız olduğu yoklama için mazeret bildirebilir.
    /// Admin değerlendirmesi sonrası onaylanırsa ilgili yoklama kaydı güncellenir.
    /// </summary>
    public class Excuse
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Mazeret bildiren öğrenci
        /// </summary>
        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public virtual User? Student { get; set; }

        /// <summary>
        /// Mazeret bildirilen yoklama kaydı
        /// Her yoklama kaydı için sadece bir mazeret olabilir (unique index)
        /// </summary>
        [Required]
        public int AttendanceRecordId { get; set; }

        [ForeignKey("AttendanceRecordId")]
        public virtual AttendanceRecord? AttendanceRecord { get; set; }

        /// <summary>
        /// Öğrencinin mazeret açıklaması
        /// </summary>
        [Required]
        [StringLength(2000, MinimumLength = 10, ErrorMessage = "Açıklama en az 10, en fazla 2000 karakter olmalıdır.")]
        public string Reason { get; set; } = string.Empty;

        /// <summary>
        /// Yüklenen belge yolu (opsiyonel)
        /// Örnek: "Uploads/Excuses/guid-filename.pdf"
        /// </summary>
        [StringLength(500)]
        public string? FilePath { get; set; }

        /// <summary>
        /// Mazeret durumu: Pending, Approved, Rejected
        /// </summary>
        [Required]
        public ExcuseStatus Status { get; set; } = ExcuseStatus.Pending;

        /// <summary>
        /// Admin'in cevabı/notu (opsiyonel)
        /// </summary>
        [StringLength(2000)]
        public string? AdminResponse { get; set; }

        /// <summary>
        /// Mazeretin gönderilme tarihi
        /// </summary>
        [Required]
        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Mazereti değerlendiren admin
        /// </summary>
        public int? ReviewedBy { get; set; }

        [ForeignKey("ReviewedBy")]
        public virtual User? Reviewer { get; set; }

        /// <summary>
        /// Mazeretin değerlendirilme tarihi
        /// </summary>
        public DateTime? ReviewedAt { get; set; }

        /// <summary>
        /// Sistemin otomatik olarak belirlediği katılamama nedeni
        /// Örnek: "Sınıf Dışında (125m)", "Hiç Katılmadı", "Başarısız Giriş"
        /// </summary>
        [StringLength(200)]
        public string? AttendanceFailureReason { get; set; }
    }

    /// <summary>
    /// Mazeret durumu enum
    /// </summary>
    public enum ExcuseStatus
    {
        /// <summary>Beklemede - Henüz değerlendirilmedi</summary>
        Pending = 0,
        
        /// <summary>Onaylandı - Devamsızlık mazeretli sayıldı</summary>
        Approved = 1,
        
        /// <summary>Reddedildi - Mazeret kabul edilmedi</summary>
        Rejected = 2
    }
}