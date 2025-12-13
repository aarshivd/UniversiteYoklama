
using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class Course
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string CourseName { get; set; }
        
        [Required]
        [StringLength(20)]
        public required string CourseCode { get; set; }
        
        public int TeacherId { get; set; }
        
        // NOT: ClassroomId veritabanında kalacak ama form'da kullanılmayacak
        // İlk oturumun classroom'u otomatik atanacak
        public int ClassroomId { get; set; }
        
        public int? DepartmentId { get; set; }
        
        public int DayOfWeek { get; set; } // 1=Pazartesi, 7=Pazar
        
        public TimeSpan StartTime { get; set; }
        
        public TimeSpan EndTime { get; set; }
        
        [Required]
        [StringLength(20)]
        public required string CourseType { get; set; } // "Theoretical", "Practical", "Both"
        
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
        
        public bool IsActive { get; set; } = true;
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        
        public int CreatedBy { get; set; }

        // Navigation Properties
        public virtual required User Teacher { get; set; }
        public virtual required Classroom Classroom { get; set; }
        public virtual Department? Department { get; set; }
        public virtual required User Creator { get; set; }
        public virtual ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();
        public virtual ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();
        public virtual ICollection<SessionTemplate> SessionTemplates { get; set; } = new List<SessionTemplate>();
        public virtual ICollection<SingleSession> SingleSessions { get; set; } = new List<SingleSession>();
    }
}