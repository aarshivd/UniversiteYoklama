using System.ComponentModel.DataAnnotations;
using UniversiteYoklamaAPI.Models.Enums;

namespace UniversiteYoklamaAPI.Models
{
    public class Semester
    {
        // B4 fix: hardcoded TimeZoneInfo kaldırıldı. Status computation artık SemesterService
        // tarafından ISystemTimeService kullanılarak yapılıyor. Geriye dönük uyumluluk için
        // CurrentTimeProvider field'ı geçici olarak korunuyor — DI mevcut değilse fallback olarak
        // SystemTimeService.SetGlobalTimeProvider(...) ile init ediliyor (Program.cs'te bir kez set).
        internal static Func<DateTime> CurrentTimeProvider = () => DateTime.UtcNow;

        public int Id { get; set; }

        [Required]
        [StringLength(20)]
        public string SemesterCode { get; set; } = string.Empty;

        [Required]
        [StringLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        public DateTime StartDate { get; set; }

        [Required]
        public DateTime EndDate { get; set; }

        public bool IsCurrent { get; set; } = false;

        [StringLength(9)]
        public string AcademicYear { get; set; } = string.Empty;

        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        [Required]
        public int DepartmentId { get; set; }

        public virtual Department Department { get; set; } = null!;


        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }

        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }

        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }

        // B2 fix: Faz 1 yeni alanlar (Yoklama-odaklı YÖK uyumlu)
        public Term Term { get; set; } = Term.Fall;
        public SemesterStatus Status { get; set; } = SemesterStatus.Planned;
        public InstructionType InstructionType { get; set; } = InstructionType.Regular;

        public int TeachingWeeks { get; set; } = 14;
        public decimal AttendanceThresholdTheory { get; set; } = 70m;
        public decimal AttendanceThresholdPractice { get; set; } = 80m;

        public DateTime? SemesterBreakStart { get; set; }
        public DateTime? SemesterBreakEnd { get; set; }

        public DateTime? UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }
        public DateTime? DeletedAt { get; set; }
        public int? DeletedBy { get; set; }

        [Timestamp]
        public byte[]? RowVersion { get; set; }


        public ICollection<Course> Courses { get; set; } = new List<Course>();

        public ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();

        public ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();

        public ICollection<ExamSession> ExamSessions { get; set; } = new List<ExamSession>();


        // Geriye dönük uyumluluk için TotalWeeks getter (frontend/mobile bu alanı bekliyor).
        // Faz 1 sonrası TeachingWeeks'i return eder. Mobile/frontend B2 migration'ı sonrası teachingWeeks field'ına geçer.
        public int TotalWeeks => TeachingWeeks;

        // Computed StatusString geriye dönük uyumluluk için.
        // Status enum'u persisted ama eski API consumer'ları "Aktif"/"Gelecek"/"Geçmiş" string'i bekliyor.
        // Frontend/mobile enum'a geçtikten sonra (Faz 3+4) bu getter kaldırılabilir.
        public string StatusString => Status switch
        {
            SemesterStatus.Active => "Aktif",
            SemesterStatus.Planned => "Gelecek",
            SemesterStatus.Completed => "Geçmiş",
            SemesterStatus.Archived => "Geçmiş",
            _ => "Gelecek"
        };

        public bool IsInDateRange(DateTime date)
        {
            return date >= StartDate && date <= EndDate;
        }
    }
}
