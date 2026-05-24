using System.ComponentModel.DataAnnotations;
using UniversiteYoklamaAPI.Models.Enums;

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

        // Faz 1 B5: Yoklama-odaklı yeni alanlar
        public Term Term { get; set; }
        public SemesterStatus StatusEnum { get; set; }
        public InstructionType InstructionType { get; set; }
        public int TeachingWeeks { get; set; } = 14;
        public decimal AttendanceThresholdTheory { get; set; } = 70m;
        public decimal AttendanceThresholdPractice { get; set; } = 80m;
        public DateTime? SemesterBreakStart { get; set; }
        public DateTime? SemesterBreakEnd { get; set; }
        public DateTime? UpdatedAt { get; set; }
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

        public Term Term { get; set; }
        public SemesterStatus StatusEnum { get; set; }
        public int TeachingWeeks { get; set; } = 14;
    }

    // Yeni: Detay sayfası + cascade impact için (Faz 1 B5)
    public class SemesterDetailDto : SemesterDto
    {
        public int EnrolledStudentCount { get; set; }
        public int ActiveCourseCount { get; set; }
        public int ActiveExamSessionCount { get; set; }
        public int AttendanceSessionCount { get; set; }
        public CascadeImpactDto? CascadeImpact { get; set; }
    }

    public class CascadeImpactDto
    {
        public int CourseCount { get; set; }
        public int EnrollmentCount { get; set; }
        public int AttendanceSessionCount { get; set; }
        public int ExamSessionCount { get; set; }
    }

    public class CreateSemesterDto
    {
        [Required(ErrorMessage = "Dönem adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Dönem adı en fazla 100 karakter olabilir.")]
        [RegularExpression(@"^[\p{L}\p{N} \-/]{1,100}$", ErrorMessage = "Dönem adı geçersiz karakter içeriyor.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Başlangıç tarihi gereklidir.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Bitiş tarihi gereklidir.")]
        public DateTime EndDate { get; set; }

        public bool IsCurrent { get; set; } = false;

        [StringLength(20, ErrorMessage = "Dönem kodu en fazla 20 karakter olabilir.")]
        [RegularExpression(@"^(\d{4}-(GUZ|BAHAR))?$", ErrorMessage = "Dönem kodu formatı: YYYY-GUZ veya YYYY-BAHAR (örn: 2025-GUZ)")]
        public string? SemesterCode { get; set; }

        [StringLength(9, ErrorMessage = "Akademik yıl formatı: YYYY-YYYY")]
        [RegularExpression(@"^(\d{4}-\d{4})?$", ErrorMessage = "Akademik yıl formatı: YYYY-YYYY (örn: 2025-2026)")]
        public string? AcademicYear { get; set; }

        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }

        // Faz 1 B5: Yoklama-odaklı yeni alanlar
        public Term Term { get; set; } = Term.Fall;
        public InstructionType InstructionType { get; set; } = InstructionType.Regular;

        [Range(5, 20, ErrorMessage = "Öğretim haftası 5-20 arasında olmalı")]
        public int TeachingWeeks { get; set; } = 14;

        [Range(50.0, 100.0, ErrorMessage = "Teorik devam eşiği 50-100 arasında olmalı")]
        public decimal AttendanceThresholdTheory { get; set; } = 70m;

        [Range(50.0, 100.0, ErrorMessage = "Uygulamalı devam eşiği 50-100 arasında olmalı")]
        public decimal AttendanceThresholdPractice { get; set; } = 80m;

        public DateTime? SemesterBreakStart { get; set; }
        public DateTime? SemesterBreakEnd { get; set; }
    }

    public class UpdateSemesterDto
    {
        [Required(ErrorMessage = "Dönem adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Dönem adı en fazla 100 karakter olabilir.")]
        [RegularExpression(@"^[\p{L}\p{N} \-/]{1,100}$", ErrorMessage = "Dönem adı geçersiz karakter içeriyor.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Başlangıç tarihi gereklidir.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Bitiş tarihi gereklidir.")]
        public DateTime EndDate { get; set; }

        [StringLength(20, ErrorMessage = "Dönem kodu en fazla 20 karakter olabilir.")]
        [RegularExpression(@"^(\d{4}-(GUZ|BAHAR))?$", ErrorMessage = "Dönem kodu formatı: YYYY-GUZ veya YYYY-BAHAR")]
        public string? SemesterCode { get; set; }

        [StringLength(9, ErrorMessage = "Akademik yıl formatı: YYYY-YYYY")]
        [RegularExpression(@"^(\d{4}-\d{4})?$", ErrorMessage = "Akademik yıl formatı: YYYY-YYYY")]
        public string? AcademicYear { get; set; }

        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }

        public Term Term { get; set; } = Term.Fall;
        public InstructionType InstructionType { get; set; } = InstructionType.Regular;

        [Range(5, 20, ErrorMessage = "Öğretim haftası 5-20 arasında olmalı")]
        public int TeachingWeeks { get; set; } = 14;

        [Range(50.0, 100.0, ErrorMessage = "Teorik devam eşiği 50-100 arasında olmalı")]
        public decimal AttendanceThresholdTheory { get; set; } = 70m;

        [Range(50.0, 100.0, ErrorMessage = "Uygulamalı devam eşiği 50-100 arasında olmalı")]
        public decimal AttendanceThresholdPractice { get; set; } = 80m;

        public DateTime? SemesterBreakStart { get; set; }
        public DateTime? SemesterBreakEnd { get; set; }
    }


    public class SemesterFilterDto
    {
        public int? SemesterId { get; set; }
        public bool? IsCurrent { get; set; }
        public string? AcademicYear { get; set; }
        public bool? IsActive { get; set; }

        // Yeni filter (B7): Term + Status
        public Term? Term { get; set; }
        public SemesterStatus? Status { get; set; }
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
