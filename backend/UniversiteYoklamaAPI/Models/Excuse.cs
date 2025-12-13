using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Öğrenci mazeret bildirimi modeli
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
        /// </summary>
        [Required]
        public int AttendanceRecordId { get; set; }

        [ForeignKey("AttendanceRecordId")]
        public virtual AttendanceRecord? AttendanceRecord { get; set; }

        /// <summary>
        /// Öğrencinin mazeret açıklaması
        /// </summary>
        [Required]
        [StringLength(2000)]
        public string? Reason { get; set; }

        /// <summary>
        /// Yüklenen belge yolu (opsiyonel)
        /// </summary>
        [StringLength(500)]
        public string? FilePath { get; set; }

        /// <summary>
        /// Mazeret durumu: Pending, Approved, Rejected
        /// </summary>
        [Required]
        public ExcuseStatus Status { get; set; } = ExcuseStatus.Pending;

        /// <summary>
        /// Yöneticinin cevabı/notu (opsiyonel)
        /// </summary>
        [StringLength(2000)]
        public string? AdminResponse { get; set; }

        /// <summary>
        /// Mazeretinin gönderilme tarihi
        /// </summary>
        [Required]
        public DateTime SubmittedAt { get; set; } = DateTime.Now;

        /// <summary>
        /// Mazeret değerlendiren yönetici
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
        Pending = 0,    // Beklemede
        Approved = 1,   // Onaylandı
        Rejected = 2    // Reddedildi
    }
}
