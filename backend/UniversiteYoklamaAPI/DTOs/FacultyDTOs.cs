using System.ComponentModel.DataAnnotations;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateFacultyDto
    {
        [Required(ErrorMessage = "Fakülte adı gereklidir.")]
        [StringLength(100, MinimumLength = 3, ErrorMessage = "Fakülte adı 3-100 karakter arasında olmalıdır.")]
        public required string Name { get; set; }

        [StringLength(20, ErrorMessage = "Fakülte kodu en fazla 20 karakter olabilir.")]
        [RegularExpression(@"^[A-Z0-9-_]*$", ErrorMessage = "Fakülte kodu sadece büyük harf, rakam, tire ve alt çizgi içerebilir.")]
        public string? Code { get; set; }

        public AcademicUnitType Type { get; set; } = AcademicUnitType.Fakulte;
    }

    public class FacultyDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public string? Code { get; set; }
        public bool IsActive { get; set; }
        public AcademicUnitType Type { get; set; }
        public DateTime CreatedDate { get; set; }
        public List<DepartmentDto> Departments { get; set; } = new();
        public int DepartmentCount { get; set; }
    }

    public class UpdateFacultyDto
    {
        [Required(ErrorMessage = "Fakülte adı gereklidir.")]
        [StringLength(100, MinimumLength = 3, ErrorMessage = "Fakülte adı 3-100 karakter arasında olmalıdır.")]
        public required string Name { get; set; }

        [StringLength(20, ErrorMessage = "Fakülte kodu en fazla 20 karakter olabilir.")]
        [RegularExpression(@"^[A-Z0-9-_]*$", ErrorMessage = "Fakülte kodu sadece büyük harf, rakam, tire ve alt çizgi içerebilir.")]
        public string? Code { get; set; }

        public bool IsActive { get; set; } = true;

        public AcademicUnitType Type { get; set; } = AcademicUnitType.Fakulte;
    }

    public class FacultyDetailDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public string? Code { get; set; }
        public bool IsActive { get; set; }
        public AcademicUnitType Type { get; set; }
        public DateTime CreatedDate { get; set; }
        public int? DeanId { get; set; }
        public string? DeanName { get; set; }
        public string? DeanEmail { get; set; }
        public int DepartmentCount { get; set; }
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int AdminCount { get; set; }
    }

    public class FacultyWithDepartmentsDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public string? Code { get; set; }
        public AcademicUnitType Type { get; set; }
        public List<DepartmentSimpleDto> Departments { get; set; } = new();
    }

    public class DepartmentSimpleDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public string? Code { get; set; }
    }
    
    public class UserListDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string UserType { get; set; }
        public string? StudentNumber { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public bool IsActive { get; set; }
        public bool IsEmailVerified { get; set; }
        public DateTime CreatedDate { get; set; }
    }

    public class TeacherDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string FullName { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int? CourseCount { get; set; }
        public bool IsActive { get; set; }
    }

    public class StudentDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string FullName { get; set; }
        public required string StudentNumber { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int? EnrolledCourseCount { get; set; }
        public bool IsActive { get; set; }
        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class AdminDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string FullName { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
    }

    public class DepartmentUsersDto
    {
        public int DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public required string FacultyName { get; set; }
        public int TeacherCount { get; set; }
        public int StudentCount { get; set; }
        public int AdminCount { get; set; }
        public List<TeacherDto> Teachers { get; set; } = new();
        public List<StudentDto> Students { get; set; } = new();
    }

    public class UpdateUserDto
    {
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public string? StudentNumber { get; set; }
        public int? FacultyId { get; set; }
        public int? DepartmentId { get; set; }
    }

    public class AdminCreateUserDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public required string Email { get; set; }

        [System.ComponentModel.DataAnnotations.Required]
        public required string Password { get; set; }

        [System.ComponentModel.DataAnnotations.Required]
        public required string FirstName { get; set; }

        [System.ComponentModel.DataAnnotations.Required]
        public required string LastName { get; set; }

        [System.ComponentModel.DataAnnotations.Required]
        public required string UserType { get; set; }

        public string? StudentNumber { get; set; }
    }
}
