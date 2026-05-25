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
        public required string UserType { get; set; }
        
        [StringLength(20)]
        public string? StudentNumber { get; set; }
        
        public int? FacultyId { get; set; }
        public int? DepartmentId { get; set; }

        public bool IsEmailVerified { get; set; } = false;
        public string? EmailVerificationCode { get; set; }
        public DateTime? EmailVerificationCodeExpiry { get; set; }
        
        public string? PasswordResetToken { get; set; }
        public DateTime? PasswordResetTokenExpiry { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public DateTime UpdatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public int? PromotedBy { get; set; }

        public DateTime? PromotedDate { get; set; }

        
        public int TokenVersion { get; set; } = 0;

        public DateTime? LastTokenVersionUpdate { get; set; }


        public string? DeviceChangeVerificationCode { get; set; }

        public DateTime? DeviceChangeVerificationCodeExpiry { get; set; }

        public string? DeviceChangeVerifiedToken { get; set; }

        public DateTime? DeviceChangeVerifiedTokenExpiry { get; set; }

        public virtual Faculty? Faculty { get; set; }
        public virtual Department? Department { get; set; }
        public virtual User? Promoter { get; set; }
        public virtual ICollection<Course> TeacherCourses { get; set; } = new List<Course>();
        public virtual ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();
        public virtual ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();
        public virtual ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
        
        public virtual ICollection<StudentDevice> StudentDevices { get; set; } = new List<StudentDevice>();
        public virtual ICollection<DeviceChangeRequest> DeviceChangeRequests { get; set; } = new List<DeviceChangeRequest>();

        public bool ForcePasswordChange { get; set; } = false;

        public byte[]? ProfilePhoto { get; set; }

        [StringLength(100)]
        public string? ProfilePhotoContentType { get; set; }

        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public static class UserRoles
    {
        public const string Student = "Student";
        public const string Teacher = "Teacher";
        public const string Admin = "Admin";
        public const string SuperAdmin = "SuperAdmin";
        public const string AlfaAdmin = "AlfaAdmin";

        public static readonly string[] AllRoles = { Student, Teacher, Admin, SuperAdmin, AlfaAdmin };
        public static readonly string[] RegistrableRoles = { Student, Teacher };
        public static readonly string[] PromotableToAdmin = { Teacher };
        public static readonly string[] PromotableToSuperAdmin = { Admin, Teacher };
    }
}
