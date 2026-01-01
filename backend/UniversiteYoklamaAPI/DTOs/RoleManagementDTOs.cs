using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    // ============================================
    // TERFİ / TENZİL DTO'LARI
    // ============================================

    /// <summary>
    /// Öğretmeni Admin'e (Bölüm Danışmanı) terfi ettirmek için DTO
    /// SuperAdmin tarafından kullanılır
    /// </summary>
    public class PromoteToAdminDto
    {
        [Required(ErrorMessage = "Öğretmen ID'si gereklidir.")]
        public int TeacherId { get; set; }

        [Required(ErrorMessage = "Bölüm ID'si gereklidir.")]
        public int DepartmentId { get; set; }

        [StringLength(500, ErrorMessage = "Terfi notu en fazla 500 karakter olabilir.")]
        public string? Note { get; set; }
    }

    /// <summary>
    /// Admin'i Teacher'a tenzil ettirmek için DTO
    /// SuperAdmin tarafından kullanılır
    /// </summary>
    public class DemoteToTeacherDto
    {
        [Required(ErrorMessage = "Admin ID'si gereklidir.")]
        public int AdminId { get; set; }

        [StringLength(500, ErrorMessage = "Tenzil notu en fazla 500 karakter olabilir.")]
        public string? Note { get; set; }
    }

    /// <summary>
    /// Admin'i SuperAdmin'e (Dekan) terfi ettirmek için DTO
    /// AlfaAdmin tarafından kullanılır
    /// </summary>
    public class PromoteToSuperAdminDto
    {
        [Required(ErrorMessage = "Admin ID'si gereklidir.")]
        public int AdminId { get; set; }

        [Required(ErrorMessage = "Fakülte ID'si gereklidir.")]
        public int FacultyId { get; set; }

        [StringLength(500, ErrorMessage = "Terfi notu en fazla 500 karakter olabilir.")]
        public string? Note { get; set; }
    }

    /// <summary>
    /// SuperAdmin'i Admin'e tenzil ettirmek için DTO
    /// AlfaAdmin tarafından kullanılır
    /// </summary>
    public class DemoteToAdminDto
    {
        [Required(ErrorMessage = "SuperAdmin ID'si gereklidir.")]
        public int SuperAdminId { get; set; }

        [Required(ErrorMessage = "Bölüm ID'si gereklidir.")]
        public int DepartmentId { get; set; }

        [StringLength(500, ErrorMessage = "Tenzil notu en fazla 500 karakter olabilir.")]
        public string? Note { get; set; }
    }

    /// <summary>
    /// Terfi/Tenzil işlemi sonucu
    /// </summary>
    public class RoleChangeResultDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public int UserId { get; set; }
        public string? PreviousRole { get; set; }
        public string? NewRole { get; set; }
        public DateTime? ChangedAt { get; set; }
    }

    // ============================================
    // KULLANICI YÖNETİMİ DTO'LARI
    // ============================================

    /// <summary>
    /// Kullanıcı detayları (yönetim paneli için)
    /// </summary>
    public class UserManagementDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string UserType { get; set; }
        public string? StudentNumber { get; set; }
        public bool IsEmailVerified { get; set; }
        public bool IsActive { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public DateTime CreatedDate { get; set; }
        public DateTime UpdatedDate { get; set; }
        public int? PromotedBy { get; set; }
        public string? PromotedByName { get; set; }
        public DateTime? PromotedDate { get; set; }
    }

    /// <summary>
    /// Fakültedeki öğretmenler listesi (SuperAdmin için)
    /// </summary>
    public class FacultyTeacherDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int CourseCount { get; set; }
        public bool IsActive { get; set; }
        public bool CanPromoteToAdmin { get; set; } // Zaten Admin değilse true
    }

    /// <summary>
    /// Fakültedeki adminler listesi (SuperAdmin için)
    /// </summary>
    public class FacultyAdminDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public DateTime? PromotedDate { get; set; }
        public string? PromotedByName { get; set; }
        public bool IsActive { get; set; }
    }

    // ============================================
    // SUPERADMIN RAPORLARI DTO'LARI
    // ============================================

    /// <summary>
    /// Fakülte genelindeki devamsızlık özeti (SuperAdmin için)
    /// </summary>
    public class FacultyAttendanceOverviewDto
    {
        public int FacultyId { get; set; }
        public required string FacultyName { get; set; }
        public int TotalDepartments { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalSessions { get; set; }
        public double OverallAttendanceRate { get; set; }
        public List<DepartmentAttendanceSummaryDto> DepartmentSummaries { get; set; } = new();
    }

    /// <summary>
    /// Bölüm bazında devamsızlık özeti
    /// </summary>
    public class DepartmentAttendanceSummaryDto
    {
        public int DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public string? DepartmentCode { get; set; }
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; } // Devamsızlık limiti aşmak üzere olan öğrenciler
        public string? AdminName { get; set; } // Bölüm danışmanı adı
    }

    /// <summary>
    /// Fakültedeki ders bazlı devamsızlık detayları (SuperAdmin için)
    /// </summary>
    public class FacultyCourseAttendanceDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; }
        public int? DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public int? TeacherId { get; set; }
        public required string TeacherName { get; set; }
        public int StudentCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public DateTime? LastSessionDate { get; set; }
    }

    // ============================================
    // ALFA ADMIN RAPORLARI DTO'LARI
    // ============================================

    /// <summary>
    /// Üniversite genelindeki devamsızlık özeti (AlfaAdmin için)
    /// </summary>
    public class UniversityAttendanceOverviewDto
    {
        public int TotalFaculties { get; set; }
        public int TotalDepartments { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalAdmins { get; set; }
        public int TotalSuperAdmins { get; set; }
        public int TotalSessions { get; set; }
        public double OverallAttendanceRate { get; set; }
        public int TotalStudentsAtRisk { get; set; }
        public List<FacultyAttendanceSummaryDto> FacultySummaries { get; set; } = new();
    }

    /// <summary>
    /// Fakülte bazında devamsızlık özeti (AlfaAdmin için)
    /// </summary>
    public class FacultyAttendanceSummaryDto
    {
        public int FacultyId { get; set; }
        public required string FacultyName { get; set; }
        public string? FacultyCode { get; set; }
        public string? DeanName { get; set; }
        public int DepartmentCount { get; set; }
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
    }

    /// <summary>
    /// Tüm kullanıcıların rol dağılımı (AlfaAdmin için)
    /// </summary>
    public class UserRoleDistributionDto
    {
        public int TotalUsers { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int AdminCount { get; set; }
        public int SuperAdminCount { get; set; }
        public int AlfaAdminCount { get; set; }
        public int ActiveUsers { get; set; }
        public int InactiveUsers { get; set; }
        public int UnverifiedUsers { get; set; }
    }

    /// <summary>
    /// SuperAdmin listesi (AlfaAdmin için)
    /// </summary>
    public class SuperAdminListDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public DateTime? PromotedDate { get; set; }
        public string? PromotedByName { get; set; }
        public bool IsActive { get; set; }
    }

    // ============================================
    // BÖLÜM YÖNETİMİ DTO'LARI (SUPERADMIN İÇİN)
    // ============================================

    /// <summary>
    /// SuperAdmin'in bölüm oluşturması için DTO
    /// </summary>
    public class SuperAdminCreateDepartmentDto
    {
        [Required(ErrorMessage = "Bölüm adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Bölüm adı en fazla 100 karakter olabilir.")]
        public required string Name { get; set; }

        [StringLength(20, ErrorMessage = "Bölüm kodu en fazla 20 karakter olabilir.")]
        public string? Code { get; set; }
    }

    /// <summary>
    /// SuperAdmin'in bölüm güncellemesi için DTO
    /// </summary>
    public class SuperAdminUpdateDepartmentDto
    {
        [Required(ErrorMessage = "Bölüm adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Bölüm adı en fazla 100 karakter olabilir.")]
        public required string Name { get; set; }

        [StringLength(20, ErrorMessage = "Bölüm kodu en fazla 20 karakter olabilir.")]
        public string? Code { get; set; }

        public bool IsActive { get; set; } = true;
    }

    /// <summary>
    /// Bölüm detay bilgileri (SuperAdmin için)
    /// </summary>
    public class DepartmentDetailDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public string? Code { get; set; }
        public int FacultyId { get; set; }
        public required string FacultyName { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedDate { get; set; }
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public string? AdminName { get; set; }
        public int? AdminId { get; set; }
    }

    // ============================================
    // KULLANICI DURUM DEĞİŞİKLİĞİ DTO'LARI
    // ============================================

    /// <summary>
    /// Kullanıcıyı aktif/pasif yapma DTO'su
    /// </summary>
    public class ToggleUserStatusDto
    {
        [Required(ErrorMessage = "Kullanıcı ID'si gereklidir.")]
        public int UserId { get; set; }

        public bool IsActive { get; set; }

        [StringLength(500, ErrorMessage = "Not en fazla 500 karakter olabilir.")]
        public string? Note { get; set; }
    }

    /// <summary>
    /// Kullanıcı durum değişikliği sonucu
    /// </summary>
    public class UserStatusResultDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public int UserId { get; set; }
        public bool NewStatus { get; set; }
    }
}