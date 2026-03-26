using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    // Response DTO
    public class ExamSessionDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public int SemesterId { get; set; }
        public int? TeacherId { get; set; }
        public string? TeacherName { get; set; }
        public string ExamType { get; set; } = string.Empty; // "Midterm", "Final", "Makeup"
        public string ExamTypeName => ExamType switch { "Midterm" => "Vize", "Final" => "Final", "Makeup" => "Bütünleme", _ => ExamType };
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public string Date => StartDateTime.ToString("yyyy-MM-dd");
        public string StartTime => StartDateTime.ToString("HH:mm");
        public string EndTime => EndDateTime.ToString("HH:mm");
        public int DurationMinutes => (int)(EndDateTime - StartDateTime).TotalMinutes;
        public string? Notes { get; set; }
        public bool IsActive { get; set; }
    }

    // List summary DTO
    public class ExamSessionListItemDto
    {
        public int Id { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string? TeacherName { get; set; }
        public string ExamType { get; set; } = string.Empty;
        public string ExamTypeName => ExamType switch { "Midterm" => "Vize", "Final" => "Final", "Makeup" => "Bütünleme", _ => ExamType };
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public string DateFormatted => StartDateTime.ToString("dd.MM.yyyy");
        public string TimeRange => $"{StartDateTime:HH:mm} - {EndDateTime:HH:mm}";
        public bool IsActive { get; set; }
    }

    // Create request
    public class CreateExamSessionDto
    {
        [Required] public int CourseId { get; set; }
        [Required] public int ClassroomId { get; set; }
        [Required] public int SemesterId { get; set; }
        public int? TeacherId { get; set; }
        [Required][RegularExpression("^(Midterm|Final|Makeup)$")] public string ExamType { get; set; } = string.Empty;
        [Required] public DateTime StartDateTime { get; set; }
        [Required] public DateTime EndDateTime { get; set; }
        [StringLength(500)] public string? Notes { get; set; }
    }

    // Update request
    public class UpdateExamSessionDto
    {
        [Required] public int ClassroomId { get; set; }
        public int? TeacherId { get; set; }
        [Required] public DateTime StartDateTime { get; set; }
        [Required] public DateTime EndDateTime { get; set; }
        [StringLength(500)] public string? Notes { get; set; }
    }

    // Batch validation request (for DnD planner)
    public class ExamBatchValidationRequestDto
    {
        [Required] public int SemesterId { get; set; }
        [Required] public string ExamType { get; set; } = string.Empty;
        [Required][MinLength(1)] public List<ExamBatchDraftDto> Exams { get; set; } = new();
        public List<int>? ExcludeExamIds { get; set; }
    }

    // Single exam draft in batch
    public class ExamBatchDraftDto
    {
        [Required] public string TempId { get; set; } = string.Empty;
        public int? OriginalExamId { get; set; }
        [Required] public int CourseId { get; set; }
        [Required] public int ClassroomId { get; set; }
        public int? TeacherId { get; set; }
        [Required] public DateTime StartDateTime { get; set; }
        [Required] public DateTime EndDateTime { get; set; }
        [StringLength(500)] public string? Notes { get; set; }
    }

    // Batch validation result
    public class ExamBatchValidationResultDto
    {
        public bool IsValid { get; set; }
        public int TotalExams { get; set; }
        public int ConflictCount { get; set; }
        public List<ExamBatchConflictDto> Conflicts { get; set; } = new();
    }

    public class ExamBatchConflictDto
    {
        public string ConflictType { get; set; } = string.Empty; // "TeacherOverlap", "ClassroomOverlap"
        public string Severity { get; set; } = "Error";
        public string Message { get; set; } = string.Empty;
        public string Exam1TempId { get; set; } = string.Empty;
        public string Exam1CourseName { get; set; } = string.Empty;
        public string? Exam2TempId { get; set; }
        public string? Exam2CourseName { get; set; }
        public string ResourceName { get; set; } = string.Empty;
    }

    // Batch apply result
    public class ExamBatchApplyResultDto
    {
        public bool Success { get; set; }
        public int ExamsCreated { get; set; }
        public int ExamsUpdated { get; set; }
        public string? ErrorMessage { get; set; }
    }

    // Course exam status (for semester overview)
    public class CourseExamStatusDto
    {
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string? TeacherName { get; set; }
        public ExamSessionDto? MidtermExam { get; set; }
        public ExamSessionDto? FinalExam { get; set; }
        public ExamSessionDto? MakeupExam { get; set; }
    }

    // Start exam attendance request
    public class StartExamAttendanceDto
    {
        [Required] public int ExamSessionId { get; set; }
        [Range(1, 300)] public int DurationMinutes { get; set; } = 60;
    }
}
