using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{

    public class SemesterDto
    {
        public int Id { get; set; }
        public string SemesterCode { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsCurrent { get; set; }
        public string AcademicYear { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public int CourseCount { get; set; }
        public int TotalWeeks { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedDate { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }
    }

    public class SemesterListItemDto
    {
        public int Id { get; set; }
        public string SemesterCode { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsCurrent { get; set; }
        public string Status { get; set; } = string.Empty;
        public int CourseCount { get; set; }
        public int TotalWeeks { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }
    }

    public class CreateSemesterDto
    {
        [Required(ErrorMessage = "Dönem adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Dönem adı en fazla 100 karakter olabilir.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Başlangıç tarihi gereklidir.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Bitiş tarihi gereklidir.")]
        public DateTime EndDate { get; set; }

        public bool IsCurrent { get; set; } = false;

        [StringLength(20, ErrorMessage = "Dönem kodu en fazla 20 karakter olabilir.")]
        public string? SemesterCode { get; set; }

        [StringLength(9, ErrorMessage = "Akademik yıl formatı: YYYY-YYYY")]
        public string? AcademicYear { get; set; }

        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }
    }

    public class UpdateSemesterDto
    {
        [Required(ErrorMessage = "Dönem adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Dönem adı en fazla 100 karakter olabilir.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Başlangıç tarihi gereklidir.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Bitiş tarihi gereklidir.")]
        public DateTime EndDate { get; set; }

        [StringLength(20, ErrorMessage = "Dönem kodu en fazla 20 karakter olabilir.")]
        public string? SemesterCode { get; set; }

        [StringLength(9, ErrorMessage = "Akademik yıl formatı: YYYY-YYYY")]
        public string? AcademicYear { get; set; }

        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }
    }


    public class SemesterFilterDto
    {
        public int? SemesterId { get; set; }
        public bool? IsCurrent { get; set; }
        public string? AcademicYear { get; set; }
        public bool? IsActive { get; set; }
    }

    public class SemesterCourseDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public int StudentCount { get; set; }
        public int SessionCount { get; set; }
        public bool IsActive { get; set; }
        public DateTime AssignedDate { get; set; }
    }

    public class SemesterAssignmentResultDto
    {
        public int TotalRequested { get; set; }
        public int SuccessCount { get; set; }
        public int AlreadyAssignedCount { get; set; }
        public int FailedCount { get; set; }
        public List<string> Messages { get; set; } = new();
    }
}
