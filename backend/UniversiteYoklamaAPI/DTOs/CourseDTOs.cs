using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateCourseDto
    {
        [Required(ErrorMessage = "Ders adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Ders adı en fazla 100 karakter olabilir.")]
        public string CourseName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ders kodu gereklidir.")]
        [StringLength(20, ErrorMessage = "Ders kodu en fazla 20 karakter olabilir.")]
        public string CourseCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Öğretmen seçimi gereklidir.")]
        public int TeacherId { get; set; }

        [Required(ErrorMessage = "Dönem seçimi zorunludur.")]
        public int SemesterId { get; set; }

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir.")]
        [MinLength(1, ErrorMessage = "En az bir oturum şablonu eklemelisiniz.")]
        public List<CreateSessionTemplateDto> SessionTemplates { get; set; } = new();

        public AbsenceLimitsDto? AbsenceLimits { get; set; }
    }

    public class CopyCourseToSemesterDto
    {
        [Required(ErrorMessage = "Hedef dönem ID'si gereklidir.")]
        public int TargetSemesterId { get; set; }
    }

    public class CourseSemesterPresenceDto
    {
        public int CourseId { get; set; }
        public int SemesterId { get; set; }
        public string SemesterName { get; set; } = string.Empty;
        public string SemesterCode { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class UpdateCourseDto
    {
        [Required(ErrorMessage = "Ders adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Ders adı en fazla 100 karakter olabilir.")]
        public string CourseName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ders kodu gereklidir.")]
        [StringLength(20, ErrorMessage = "Ders kodu en fazla 20 karakter olabilir.")]
        public string CourseCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Öğretmen seçimi gereklidir.")]
        public int TeacherId { get; set; }

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir.")]
        [MinLength(1, ErrorMessage = "En az bir oturum şablonu eklemelisiniz.")]
        public List<CreateSessionTemplateDto> SessionTemplates { get; set; } = new();

        public AbsenceLimitsDto? AbsenceLimits { get; set; }
    }

    public class CourseDto
    {
        public int Id { get; set; }
        public int CourseId => Id;
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        
        public int? TeacherId { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }

        public int SemesterId { get; set; }
        public string? SemesterName { get; set; }
        public int? CopiedFromCourseId { get; set; }

        public string CourseType { get; set; } = string.Empty;
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
        public int? TheoreticalAbsenceLimitPercentage { get; set; }
        public int? PracticalAbsenceLimitPercentage { get; set; }
        
        public int StudentCount { get; set; }
        public int TotalSessionCount { get; set; }
        public int TheoreticalSessionCount { get; set; }
        public int PracticalSessionCount { get; set; }

        public int EnrolledStudents { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int AtRiskCount { get; set; }

        public bool IsActive { get; set; }
        public DateTime CreatedDate { get; set; }

        public List<SessionTemplateDto> SessionTemplates { get; set; } = new();
        public List<SingleSessionDto> SingleSessions { get; set; } = new();

        public string ScheduleSummary { get; set; } = string.Empty;
    }

    public class CourseListItemDto
    {
        public int Id { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string? DepartmentName { get; set; }
        public int SemesterId { get; set; }
        public string? SemesterName { get; set; }
        public string CourseType { get; set; } = string.Empty;
        public int StudentCount { get; set; }
        public int SessionCount { get; set; }
        public string ScheduleSummary { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class AbsenceLimitsDto : IValidatableObject
    {
        [Range(0, 500, ErrorMessage = "Teorik devamsızlık limiti 0-500 arasında olmalıdır.")]
        public int? TheoreticalAbsenceLimit { get; set; }

        [Range(0, 500, ErrorMessage = "Uygulama devamsızlık limiti 0-500 arasında olmalıdır.")]
        public int? PracticalAbsenceLimit { get; set; }

        [Range(0, 100, ErrorMessage = "Teorik devamsızlık yüzdesi 0-100 arasında olmalıdır.")]
        public int? TheoreticalAbsenceLimitPercentage { get; set; }

        [Range(0, 100, ErrorMessage = "Uygulama devamsızlık yüzdesi 0-100 arasında olmalıdır.")]
        public int? PracticalAbsenceLimitPercentage { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if (TheoreticalAbsenceLimit.HasValue && TheoreticalAbsenceLimitPercentage.HasValue)
            {
                yield return new ValidationResult(
                    "Teorik devamsızlık limiti için sayı VEYA yüzde girin, ikisini birden değil.",
                    new[] { nameof(TheoreticalAbsenceLimit), nameof(TheoreticalAbsenceLimitPercentage) });
            }

            if (PracticalAbsenceLimit.HasValue && PracticalAbsenceLimitPercentage.HasValue)
            {
                yield return new ValidationResult(
                    "Uygulama devamsızlık limiti için sayı VEYA yüzde girin, ikisini birden değil.",
                    new[] { nameof(PracticalAbsenceLimit), nameof(PracticalAbsenceLimitPercentage) });
            }
        }
    }

    public class AssignStudentToCourseDto
    {
        [Required(ErrorMessage = "Öğrenci ID gereklidir.")]
        public int StudentId { get; set; }

        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
    }

    public class BulkAssignStudentsDto
    {
        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
        
        [Required(ErrorMessage = "En az bir öğrenci seçilmelidir.")]
        [MinLength(1, ErrorMessage = "En az bir öğrenci seçilmelidir.")]
        public List<int> StudentIds { get; set; } = new();
    }

    public class BulkAssignResultDto
    {
        public int TotalRows { get; set; }
        public int Assigned { get; set; }
        public int Reactivated { get; set; }
        public int AlreadyAssigned { get; set; }
        public int SuccessCount { get; set; }
        public int FailCount { get; set; }
        public List<FailedRowDto> FailedRows { get; set; } = new();
        public List<string> Messages { get; set; } = new();
    }

    public class FailedRowDto
    {
        public int Row { get; set; }
        public string? StudentNumber { get; set; }
        public string? Email { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public string Reason { get; set; } = string.Empty;
    }

    public class RemoveStudentFromCourseDto
    {
        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
        
        [Required(ErrorMessage = "Öğrenci ID gereklidir.")]
        public int StudentId { get; set; }
    }
}
