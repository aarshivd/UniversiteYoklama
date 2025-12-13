using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class User
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string Email { get; set; }
        
        [Required]
        [StringLength(255)]
        public required string PasswordHash { get; set; }
        
        [Required]
        [StringLength(50)]
        public required string FirstName { get; set; }
        
        [Required]
        [StringLength(50)]
        public required string LastName { get; set; }
        
        [Required]
        [StringLength(20)]
        public required string UserType { get; set; } // Student, Teacher, Admin
        
        [StringLength(20)]
        public string? StudentNumber { get; set; }
        
        // Fakülte ve Bölüm bilgileri
        public int? FacultyId { get; set; }
        public int? DepartmentId { get; set; }

        // Email doğrulama alanları
        public bool IsEmailVerified { get; set; } = false;
        public string? EmailVerificationCode { get; set; }
        public DateTime? EmailVerificationCodeExpiry { get; set; }
        
        // Şifre sıfırlama alanları
        public string? PasswordResetToken { get; set; }
        public DateTime? PasswordResetTokenExpiry { get; set; }
        
        public bool IsActive { get; set; } = true;
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        
        public DateTime UpdatedDate { get; set; } = DateTime.Now;

        // Navigation Properties
        public virtual Faculty? Faculty { get; set; }
        public virtual Department? Department { get; set; }
        public virtual ICollection<Course> TeacherCourses { get; set; } = new List<Course>();
        public virtual ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();
        public virtual ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();
        public virtual ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
    }
}
