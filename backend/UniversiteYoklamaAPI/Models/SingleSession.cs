using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Tek seferlik oturum modeli
    /// Telafi dersleri, ek oturumlar, özel etkinlikler için kullanılır
    /// Haftalık şablondan bağımsız, belirli bir tarih ve saatte gerçekleşir
    /// </summary>
    public class SingleSession
    {
        [Key]
        public int Id { get; set; }
        
        /// <summary>
        /// Bağlı olduğu ders
        /// </summary>
        [Required]
        public int CourseId { get; set; }
        
        /// <summary>
        /// Oturumun yapılacağı sınıf
        /// </summary>
        [Required]
        public int ClassroomId { get; set; }
        
        /// <summary>
        /// Oturum türü: "Theoretical" veya "Practical"
        /// </summary>
        [Required]
        [StringLength(20)]
        public string SessionType { get; set; } = "Theoretical";
        
        /// <summary>
        /// Oturum başlangıç tarihi ve saati
        /// </summary>
        [Required]
        public DateTime StartDateTime { get; set; }
        
        /// <summary>
        /// Oturum bitiş tarihi ve saati
        /// </summary>
        [Required]
        public DateTime EndDateTime { get; set; }
        
        /// <summary>
        /// Oturum notları (telafi nedeni, açıklama vb.)
        /// </summary>
        [StringLength(500)]
        public string? Notes { get; set; }
        
        /// <summary>
        /// Tek seferlik oturum mu? (Her zaman true)
        /// </summary>
        public bool IsOneTime { get; set; } = true;
        
        public bool IsActive { get; set; } = true;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
        
        /// <summary>
        /// Oturumu oluşturan kullanıcı
        /// </summary>
        public int CreatedBy { get; set; }

        /// <summary>
        /// Oturum öğretmeni (null ise dersin öğretmeni kullanılır)
        /// </summary>
        public int? TeacherId { get; set; }

        // Navigation Properties
        [ForeignKey("CourseId")]
        public virtual Course? Course { get; set; }

        [ForeignKey("ClassroomId")]
        public virtual Classroom? Classroom { get; set; }

        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }

        [ForeignKey("TeacherId")]
        public virtual User? Teacher { get; set; }

        #region Computed Properties

        /// <summary>
        /// Oturum süresi (dakika)
        /// </summary>
        [NotMapped]
        public int DurationMinutes => (int)(EndDateTime - StartDateTime).TotalMinutes;

        /// <summary>
        /// Oturumun hangi güne denk geldiği (0-6)
        /// </summary>
        [NotMapped]
        public int DayOfWeek => (int)StartDateTime.DayOfWeek;

        /// <summary>
        /// Oturumun Türkçe gün adı
        /// </summary>
        [NotMapped]
        public string DayName => GetDayName();

        #endregion

        #region Helper Methods

        /// <summary>
        /// DayOfWeek değerini Türkçe gün adına çevirir
        /// </summary>
        public string GetDayName()
        {
            return DayOfWeek switch
            {
                0 => "Pazartesi",
                1 => "Salı",
                2 => "Çarşamba",
                3 => "Perşembe",
                4 => "Cuma",
                5 => "Cumartesi",
                6 => "Pazar",
                _ => "Bilinmeyen"
            };
        }

        /// <summary>
        /// Oturumun geçmiş olup olmadığını kontrol eder
        /// </summary>
        /// ✅ FIX: Use DateTime.UtcNow for timezone safety
        public bool IsPast => EndDateTime < DateTime.UtcNow;

        /// <summary>
        /// Oturumun şu anda aktif olup olmadığını kontrol eder
        /// </summary>
        /// ✅ FIX: Use DateTime.UtcNow for timezone safety
        public bool IsCurrentlyActive => StartDateTime <= DateTime.UtcNow && EndDateTime >= DateTime.UtcNow;

        #endregion
    }
}