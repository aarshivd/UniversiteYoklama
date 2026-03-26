using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Ders tanımı modeli
    /// NOT: Oturum bilgileri (gün, saat, sınıf) artık SessionTemplate ve SingleSession'da yönetilir.
    /// Bir ders birden fazla oturuma sahip olabilir (örn: Pazartesi 09:00 Teorik + Çarşamba 14:00 Uygulama)
    /// </summary>
    public class Course
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public string CourseName { get; set; } = string.Empty;
        
        [Required]
        [StringLength(20)]
        public string CourseCode { get; set; } = string.Empty;
        
        /// <summary>
        /// Dersin sorumlu öğretmeni
        /// </summary>
        public int? TeacherId { get; set; }
        
        /// <summary>
        /// Dersin bağlı olduğu bölüm
        /// </summary>
        public int? DepartmentId { get; set; }
        
        /// <summary>
        /// Ders türü: "Theoretical", "Practical", "Both"
        /// SessionTemplate'lerden otomatik hesaplanır
        /// </summary>
        [Required]
        [StringLength(20)]
        public string CourseType { get; set; } = "Both";
        
        /// <summary>
        /// Teorik oturumlar için maksimum devamsızlık sayısı
        /// </summary>
        public int? TheoreticalAbsenceLimit { get; set; }

        /// <summary>
        /// Uygulama oturumları için maksimum devamsızlık sayısı
        /// </summary>
        public int? PracticalAbsenceLimit { get; set; }

        /// <summary>
        /// Teorik oturumlar için maksimum devamsızlık yüzdesi (0-100)
        /// </summary>
        public int? TheoreticalAbsenceLimitPercentage { get; set; }

        /// <summary>
        /// Uygulama oturumları için maksimum devamsızlık yüzdesi (0-100)
        /// </summary>
        public int? PracticalAbsenceLimitPercentage { get; set; }
        
        public bool IsActive { get; set; } = true;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
        
        /// <summary>
        /// Dersi oluşturan kullanıcı (Admin)
        /// </summary>
        public int CreatedBy { get; set; }

        // Navigation Properties
        [ForeignKey("TeacherId")]
        public virtual User? Teacher { get; set; }
        
        [ForeignKey("DepartmentId")]
        public virtual Department? Department { get; set; }
        
        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }
        
        /// <summary>
        /// Derse kayıtlı öğrenciler
        /// </summary>
        public virtual ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();
        
        /// <summary>
        /// Haftalık tekrarlayan oturum şablonları
        /// </summary>
        public virtual ICollection<SessionTemplate> SessionTemplates { get; set; } = new List<SessionTemplate>();
        
        /// <summary>
        /// Tek seferlik oturumlar (telafi, ek ders vb.)
        /// </summary>
        public virtual ICollection<SingleSession> SingleSessions { get; set; } = new List<SingleSession>();
        
        /// <summary>
        /// Aktif yoklama oturumları
        /// </summary>
        public virtual ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();

        /// <summary>
        /// Bu dersin atandığı dönemler (many-to-many)
        /// </summary>
        public virtual ICollection<CourseSemester> CourseSemesters { get; set; } = new List<CourseSemester>();

        /// <summary>
        /// Bu dersin sınav oturumları
        /// </summary>
        public virtual ICollection<ExamSession> ExamSessions { get; set; } = new List<ExamSession>();

        #region Computed Properties (Hesaplanan Özellikler)

        /// <summary>
        /// Toplam haftalık oturum sayısı
        /// </summary>
        [NotMapped]
        public int TotalWeeklySessionCount => SessionTemplates?.Count(st => st.IsActive) ?? 0;

        /// <summary>
        /// Toplam teorik oturum sayısı (haftalık)
        /// </summary>
        [NotMapped]
        public int TheoreticalSessionCount => SessionTemplates?
            .Count(st => st.IsActive && st.SessionType == "Theoretical") ?? 0;

        /// <summary>
        /// Toplam uygulama oturum sayısı (haftalık)
        /// </summary>
        [NotMapped]
        public int PracticalSessionCount => SessionTemplates?
            .Count(st => st.IsActive && st.SessionType == "Practical") ?? 0;

        #endregion
    }
}