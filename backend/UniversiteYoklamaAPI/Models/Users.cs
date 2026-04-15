using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Kullanıcı rolleri:
    /// - Student: Öğrenci (kayıtlı olduğu derslerin yoklamasına katılabilir)
    /// - Teacher: Öğretim Görevlisi (derslerinin yoklamasını yönetebilir)
    /// - Admin: Bölüm Danışmanı (bölümündeki tüm dersleri ve öğrencileri yönetebilir)
    /// - SuperAdmin: Dekan (fakültesindeki tüm bölümleri yönetebilir, öğretmenleri admin yapabilir)
    /// - AlfaAdmin: Rektör (tüm sistemin yönetimi, tüm fakülteleri ve kullanıcıları yönetebilir)
    /// </summary>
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
        
        /// <summary>
        /// Kullanıcı tipi: Student, Teacher, Admin, SuperAdmin, AlfaAdmin
        /// </summary>
        [Required]
        [StringLength(20)]
        public required string UserType { get; set; }
        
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

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime UpdatedDate { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Admin veya SuperAdmin'e terfi eden kullanıcıyı terfi ettiren kişinin ID'si
        /// </summary>
        public int? PromotedBy { get; set; }

        /// <summary>
        /// Terfi tarihi
        /// </summary>
        public DateTime? PromotedDate { get; set; }

        // ========== YENİ EKLENEN ALANLAR (Device Binding) ==========
        
        /// <summary>
        /// Token versiyonu - Token revocation için kullanılır.
        /// Her cihaz değişikliğinde veya güvenlik olayında artırılır.
        /// JWT'deki tokenVersion claim'i ile karşılaştırılır.
        /// </summary>
        public int TokenVersion { get; set; } = 0;

        /// <summary>
        /// Son token versiyon güncelleme tarihi
        /// </summary>
        public DateTime? LastTokenVersionUpdate { get; set; }

        // ========== Cihaz Değişiklik OTP Alanları ==========

        /// <summary>
        /// Cihaz değişiklik doğrulama kodu (6 haneli OTP)
        /// </summary>
        public string? DeviceChangeVerificationCode { get; set; }

        /// <summary>
        /// OTP kodunun son geçerlilik tarihi
        /// </summary>
        public DateTime? DeviceChangeVerificationCodeExpiry { get; set; }

        /// <summary>
        /// OTP doğrulaması sonrası verilen tek kullanımlık token
        /// </summary>
        public string? DeviceChangeVerifiedToken { get; set; }

        /// <summary>
        /// Verified token'ın son geçerlilik tarihi
        /// </summary>
        public DateTime? DeviceChangeVerifiedTokenExpiry { get; set; }

        // ========== Navigation Properties ==========
        public virtual Faculty? Faculty { get; set; }
        public virtual Department? Department { get; set; }
        public virtual User? Promoter { get; set; }
        public virtual ICollection<Course> TeacherCourses { get; set; } = new List<Course>();
        public virtual ICollection<StudentCourse> StudentCourses { get; set; } = new List<StudentCourse>();
        public virtual ICollection<AttendanceSession> AttendanceSessions { get; set; } = new List<AttendanceSession>();
        public virtual ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
        
        // YENİ: Device binding navigation properties
        public virtual ICollection<StudentDevice> StudentDevices { get; set; } = new List<StudentDevice>();
        public virtual ICollection<DeviceChangeRequest> DeviceChangeRequests { get; set; } = new List<DeviceChangeRequest>();

        /// <summary>
        /// İlk girişte şifre değişimi zorunluluğu.
        /// Seed edilen kullanıcılar için true set edilir; kullanıcı şifresini değiştirince false yapılır.
        /// </summary>
        public bool ForcePasswordChange { get; set; } = false;
    }

    /// <summary>
    /// Kullanıcı rollerini temsil eden sabitler
    /// </summary>
    public static class UserRoles
    {
        public const string Student = "Student";
        public const string Teacher = "Teacher";
        public const string Admin = "Admin";
        public const string SuperAdmin = "SuperAdmin";
        public const string AlfaAdmin = "AlfaAdmin";

        public static readonly string[] AllRoles = { Student, Teacher, Admin, SuperAdmin, AlfaAdmin };
        public static readonly string[] RegistrableRoles = { Student, Teacher }; // Sadece bu roller kayıt olabilir
        public static readonly string[] PromotableToAdmin = { Teacher }; // Admin'e terfi edilebilecek roller
        public static readonly string[] PromotableToSuperAdmin = { Admin, Teacher }; // SuperAdmin'e (Dekan) terfi edilebilecek roller
    }
}