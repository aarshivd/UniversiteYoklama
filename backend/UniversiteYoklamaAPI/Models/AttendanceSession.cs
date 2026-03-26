using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class AttendanceSession
    {
        [Key]
        public int Id { get; set; }
        
        public int CourseId { get; set; }

        public int ClassroomId { get; set; }
        
        public int TeacherId { get; set; }
        
        [Required]
        [StringLength(500)] // QR kod için daha uzun
        public required string SessionCode { get; set; }
        
        [StringLength(1000)] // QR kod verisi için
        public string? QrCodeData { get; set; }
        
        public DateTime StartTime { get; set; }
        
        public DateTime EndTime { get; set; }
        
        public int CodeValidityDuration { get; set; } // dakika
        
        [Required]
        [StringLength(20)]
        public required string SessionType { get; set; } // "Theoretical", "Practical"
        
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Öğretmen yoklamayı doğruladı mı?
        /// </summary>
        public bool IsFinalized { get; set; } = false;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Bu yoklama oturumunun ait olduğu dönem (opsiyonel, geriye dönük uyumluluk için)
        /// </summary>
        public int? SemesterId { get; set; }

        /// <summary>
        /// Sınav yoklaması ise ilgili sınav oturumu (null = ders yoklaması)
        /// </summary>
        public int? ExamSessionId { get; set; }

        /// <summary>
        /// Sınav türü: "Midterm", "Final", "Makeup" (hızlı filtreleme, null = ders yoklaması)
        /// </summary>
        [StringLength(20)]
        public string? ExamType { get; set; }

        // Navigation Properties
        public virtual Course? Course { get; set; }
        public virtual Classroom? Classroom { get; set; } // YENİ
        public virtual User? Teacher { get; set; }
        public virtual Semester? Semester { get; set; }
        public virtual ExamSession? ExamSession { get; set; }
        public virtual ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
    }
}