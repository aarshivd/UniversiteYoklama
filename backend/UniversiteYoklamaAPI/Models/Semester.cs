using System.ComponentModel.DataAnnotations;
using UniversiteYoklamaAPI.Models.Enums;

namespace UniversiteYoklamaAPI.Models
{
    public class Semester
    {
        // B4 fix: hardcoded TimeZoneInfo kaldÄ±rÄ±ldÄ±. Status computation artÄ±k SemesterService
        // tarafÄ±ndan ISystemTimeService kullanÄ±larak yapÄ±lÄ±yor. Geriye dÃ¶nÃ¼k uyumluluk iÃ§in
        // CurrentTimeProvider field'Ä± geÃ§ici olarak korunuyor â€” DI mevcut deÄŸilse fallback olarak
        // SystemTimeService.SetGlobalTimeProvider(...) ile init ediliyor (Program.cs'te bir kez set).
        internal static Func<DateTime> CurrentTimeProvider = () => UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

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

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public int DepartmentId { get; set; }

        public virtual Department Department { get; set; } = null!;


        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }

        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }

        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }

        // B2 fix: Faz 1 yeni alanlar (Yoklama-odaklÄ± YÃ–K uyumlu)
        public Term Term { get; set; } = Term.Fall;
        public SemesterStatus Status { get; set; } = SemesterStatus.Planned;
        public InstructionType InstructionType { get; set; } = InstructionType.Regular;

        public int TeachingWeeks { get; set; } = 14;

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


        // Geriye dÃ¶nÃ¼k uyumluluk iÃ§in TotalWeeks getter (frontend/mobile bu alanÄ± bekliyor).
        // Faz 1 sonrasÄ± TeachingWeeks'i return eder. Mobile/frontend B2 migration'Ä± sonrasÄ± teachingWeeks field'Ä±na geÃ§er.
        public int TotalWeeks => TeachingWeeks;

        // Computed StatusString geriye dÃ¶nÃ¼k uyumluluk iÃ§in.
        // Status enum'u persisted ama eski API consumer'larÄ± "Aktif"/"Gelecek"/"GeÃ§miÅŸ" string'i bekliyor.
        // Frontend/mobile enum'a geÃ§tikten sonra (Faz 3+4) bu getter kaldÄ±rÄ±labilir.
        public string StatusString => Status switch
        {
            SemesterStatus.Active => "Aktif",
            SemesterStatus.Planned => "Gelecek",
            SemesterStatus.Completed => "GeÃ§miÅŸ",
            SemesterStatus.Archived => "GeÃ§miÅŸ",
            _ => "Gelecek"
        };

        public bool IsInDateRange(DateTime date)
        {
            return date >= StartDate && date <= EndDate;
        }

        public bool IsDateInExamPeriod(DateTime date)
        {
            var d = date.Date;
            if (MidtermStartDate.HasValue && MidtermEndDate.HasValue && d >= MidtermStartDate.Value.Date && d <= MidtermEndDate.Value.Date)
                return true;
            if (FinalStartDate.HasValue && FinalEndDate.HasValue && d >= FinalStartDate.Value.Date && d <= FinalEndDate.Value.Date)
                return true;
            if (MakeupStartDate.HasValue && MakeupEndDate.HasValue && d >= MakeupStartDate.Value.Date && d <= MakeupEndDate.Value.Date)
                return true;
            
            return false;
        }
    }
}
