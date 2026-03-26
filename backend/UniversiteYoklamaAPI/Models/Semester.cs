using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Akademik dönem (Güz/Bahar)
    /// </summary>
    public class Semester
    {
        /// <summary>
        /// Dinamik saat sağlayıcı — Program.cs'de ISystemTimeService ile set edilir
        /// </summary>
        internal static Func<DateTime> CurrentTimeProvider = () =>
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
            return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
        };

        public int Id { get; set; }

        /// <summary>
        /// Dönem kodu (örn: "2024-GUZ", "2025-BAHAR")
        /// </summary>
        [Required]
        [StringLength(20)]
        public string SemesterCode { get; set; } = string.Empty;

        /// <summary>
        /// Dönem adı (örn: "2024-2025 Güz Dönemi")
        /// </summary>
        [Required]
        [StringLength(100)]
        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// Dönem başlangıç tarihi
        /// </summary>
        [Required]
        public DateTime StartDate { get; set; }

        /// <summary>
        /// Dönem bitiş tarihi
        /// </summary>
        [Required]
        public DateTime EndDate { get; set; }

        /// <summary>
        /// Aktif dönem mi?
        /// </summary>
        public bool IsCurrent { get; set; } = false;

        /// <summary>
        /// Akademik yıl (örn: "2024-2025")
        /// </summary>
        [StringLength(9)]
        public string AcademicYear { get; set; } = string.Empty;

        /// <summary>
        /// Dönem aktif mi (silinmemiş)?
        /// </summary>
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Oluşturulma tarihi
        /// </summary>
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        // ─────────────────────────────────────────────────────────────────────
        // Sınav Tarih Aralıkları
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>Vize sınavı başlangıç tarihi</summary>
        public DateTime? MidtermStartDate { get; set; }
        /// <summary>Vize sınavı bitiş tarihi</summary>
        public DateTime? MidtermEndDate { get; set; }

        /// <summary>Final sınavı başlangıç tarihi</summary>
        public DateTime? FinalStartDate { get; set; }
        /// <summary>Final sınavı bitiş tarihi</summary>
        public DateTime? FinalEndDate { get; set; }

        /// <summary>Bütünleme sınavı başlangıç tarihi</summary>
        public DateTime? MakeupStartDate { get; set; }
        /// <summary>Bütünleme sınavı bitiş tarihi</summary>
        public DateTime? MakeupEndDate { get; set; }

        // ─────────────────────────────────────────────────────────────────────
        // Navigation Properties
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Bu döneme atanmış dersler (many-to-many)
        /// </summary>
        public ICollection<CourseSemester> CourseSemesters { get; set; } = new List<CourseSemester>();

        /// <summary>
        /// Bu dönemdeki öğrenci-ders kayıtları
        /// </summary>
        public ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();

        /// <summary>
        /// Bu dönemdeki yoklama oturumları
        /// </summary>
        public ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();

        /// <summary>
        /// Bu dönemdeki sınav oturumları
        /// </summary>
        public ICollection<ExamSession> ExamSessions { get; set; } = new List<ExamSession>();

        // ─────────────────────────────────────────────────────────────────────
        // Computed Properties
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Dönemin toplam hafta sayısı
        /// </summary>
        public int TotalWeeks => (int)Math.Ceiling((EndDate - StartDate).TotalDays / 7.0);

        /// <summary>
        /// Dönem durumu (Aktif, Gelecek, Geçmiş)
        /// </summary>
        public string Status
        {
            get
            {
                var now = CurrentTimeProvider();
                if (now < StartDate) return "Gelecek";
                if (now > EndDate) return "Geçmiş";
                return "Aktif";
            }
        }

        /// <summary>
        /// Dönem aktif tarih aralığında mı?
        /// </summary>
        public bool IsInDateRange(DateTime date)
        {
            return date >= StartDate && date <= EndDate;
        }
    }
}
