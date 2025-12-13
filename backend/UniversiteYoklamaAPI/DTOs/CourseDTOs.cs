using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateCourseDto
    {
        [Required(ErrorMessage = "Ders adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Ders adı en fazla 100 karakter olabilir.")]
        public required string CourseName { get; set; }

        [Required(ErrorMessage = "Ders kodu gereklidir.")]
        [StringLength(20, ErrorMessage = "Ders kodu en fazla 20 karakter olabilir.")]
        public required string CourseCode { get; set; }

        [Required(ErrorMessage = "Öğretmen seçimi gereklidir.")]
        public int TeacherId { get; set; }

        public int? DepartmentId { get; set; }

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir.")]
        public List<CreateSessionTemplateDto> SessionTemplates { get; set; } = new();

        public AbsenceLimitsDto? AbsenceLimits { get; set; }

    }

    public class CourseDto
    {
        public int Id { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public int TeacherId { get; set; }
        public required string TeacherName { get; set; }
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int DayOfWeek { get; set; }
        public required string DayOfWeekName { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public required string CourseType { get; set; }
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedDate { get; set; }
        public int StudentCount { get; set; }
        public List<SessionTemplateDto> SessionTemplates { get; set; } = new();
        public List<SingleSessionDto> SingleSessions { get; set; } = new();
    }

    public class UpdateCourseDto
    {
        [Required(ErrorMessage = "Ders adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Ders adı en fazla 100 karakter olabilir.")]
        public required string CourseName { get; set; }

        [Required(ErrorMessage = "Ders kodu gereklidir.")]
        [StringLength(20, ErrorMessage = "Ders kodu en fazla 20 karakter olabilir.")]
        public required string CourseCode { get; set; }

        [Required(ErrorMessage = "Öğretmen seçimi gereklidir.")]
        public int TeacherId { get; set; }

        public int? DepartmentId { get; set; }

        public int? ClassroomId { get; set; } // Opsiyonel - ilk oturumun sınıfı kullanılacak

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir.")]
        public List<CreateSessionTemplateDto> SessionTemplates { get; set; } = new();

        public AbsenceLimitsDto? AbsenceLimits { get; set; }

    }

    public class AssignStudentToCourseDto
    {
        [Required(ErrorMessage = "Ãƒâ€“Ã„Å¸renci ID gereklidir.")]
        public int StudentId { get; set; }

        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
    }

    // DTOs for bulk assign from Excel
    public class FailedRowDto
    {
        public int Row { get; set; }
        public string? StudentNumber { get; set; }
        public string? Email { get; set; }
        public string? FirstName { get; set; }  // Yeni eklendi
        public string? LastName { get; set; }
        public string Reason { get; set; } = string.Empty;
    }

    public class BulkAssignResultDto
    {
        public int TotalRows { get; set; }
        public int Assigned { get; set; }
        public int Reactivated { get; set; }
        public int AlreadyAssigned { get; set; }
        public List<FailedRowDto> FailedRows { get; set; } = new List<FailedRowDto>();
    
        public int SuccessCount { get; set; }
        public int FailCount { get; set; }
        public List<string> Messages { get; set; } = new();
    }
    public class RemoveStudentFromCourseDto
    {
        [Required]
        public int CourseId { get; set; }
        [Required]
        public int StudentId { get; set; }
    }
        public class BulkAssignStudentsDto
    {
        [Required]
        public int CourseId { get; set; }
        [Required]
        public required List<int> StudentIds { get; set; }
    }
    
}