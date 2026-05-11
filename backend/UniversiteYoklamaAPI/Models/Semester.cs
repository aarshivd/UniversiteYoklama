using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class Semester
    {
        internal static Func<DateTime> CurrentTimeProvider = () =>
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
            return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
        };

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


        public ICollection<Course> Courses { get; set; } = new List<Course>();

        public ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();

        public ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();

        public ICollection<ExamSession> ExamSessions { get; set; } = new List<ExamSession>();


        public int TotalWeeks => (int)Math.Ceiling((EndDate - StartDate).TotalDays / 7.0);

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

        public bool IsInDateRange(DateTime date)
        {
            return date >= StartDate && date <= EndDate;
        }
    }
}
