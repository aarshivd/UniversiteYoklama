using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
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
        
        public int? TeacherId { get; set; }
        
        public int? DepartmentId { get; set; }

        [Required]
        public int SemesterId { get; set; }

        public int? CopiedFromCourseId { get; set; }

        [Required]
        [StringLength(20)]
        public string CourseType { get; set; } = "Both";
        
        public int? TheoreticalAbsenceLimit { get; set; }

        public int? PracticalAbsenceLimit { get; set; }

        public int? TheoreticalAbsenceLimitPercentage { get; set; }

        public int? PracticalAbsenceLimitPercentage { get; set; }
        
        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
        
        public int CreatedBy { get; set; }

        [ForeignKey("TeacherId")]
        public virtual User? Teacher { get; set; }

        [ForeignKey("DepartmentId")]
        public virtual Department? Department { get; set; }

        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }

        [ForeignKey("SemesterId")]
        public virtual Semester? Semester { get; set; }

        [ForeignKey("CopiedFromCourseId")]
        public virtual Course? CopiedFromCourse { get; set; }
        
        public virtual ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();
        
        public virtual ICollection<SessionTemplate> SessionTemplates { get; set; } = new List<SessionTemplate>();
        
        public virtual ICollection<SingleSession> SingleSessions { get; set; } = new List<SingleSession>();
        
        public virtual ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();

        public virtual ICollection<ExamSession> ExamSessions { get; set; } = new List<ExamSession>();

        #region Computed Properties (Hesaplanan Ã–zellikler)

        [NotMapped]
        public int TotalWeeklySessionCount => SessionTemplates?.Count(st => st.IsActive) ?? 0;

        [NotMapped]
        public int TheoreticalSessionCount => SessionTemplates?
            .Count(st => st.IsActive && st.SessionType == "Theoretical") ?? 0;

        [NotMapped]
        public int PracticalSessionCount => SessionTemplates?
            .Count(st => st.IsActive && st.SessionType == "Practical") ?? 0;

        #endregion
    }
}
