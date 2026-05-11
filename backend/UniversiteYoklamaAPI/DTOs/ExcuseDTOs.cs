using System;
using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateExcuseDto
    {
        [Required(ErrorMessage = "Yoklama kaydı ID'si zorunludur.")]
        public int AttendanceRecordId { get; set; }

        [StringLength(2000, MinimumLength = 0, ErrorMessage = "Açıklama en fazla 2000 karakter olmalıdır.")]
        public string Reason { get; set; } = string.Empty;

        public List<int>? FileIds { get; set; }
    }

    public class ExcuseFileDto
    {
        public int Id { get; set; }
        public string OriginalFileName { get; set; } = string.Empty;
        public long FileSize { get; set; }
        public string ContentType { get; set; } = string.Empty;
        public DateTime UploadedAt { get; set; }
    }

    public class ReviewExcuseDto
    {
        [Required(ErrorMessage = "Onay durumu belirtilmelidir.")]
        public bool IsApproved { get; set; }

        [StringLength(2000, ErrorMessage = "Admin yanıtı en fazla 2000 karakter olabilir.")]
        public string? AdminResponse { get; set; }
    }

    public class ExcuseDto
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string? StudentName { get; set; }
        public string? StudentNumber { get; set; }
        public int AttendanceRecordId { get; set; }
        
        public int SessionId { get; set; }
        public string? CourseName { get; set; }
        public string? CourseCode { get; set; }
        public string? TeacherName { get; set; }
        public string? SessionType { get; set; }
        public DateTime SessionDate { get; set; }
        public DateTime SessionStartTime { get; set; }
        public DateTime SessionEndTime { get; set; }
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
        
        public bool IsPresent { get; set; }
        public bool IsLocationValid { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public string? AttendanceStatus { get; set; }
        public string? AttendanceFailureReason { get; set; }
        
        public string? Reason { get; set; }
        public List<ExcuseFileDto> Files { get; set; } = new();
        public string? Status { get; set; }
        public DateTime SubmittedAt { get; set; }
        
        public int? ReviewedBy { get; set; }
        public string? ReviewerName { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public string? AdminResponse { get; set; }
        public bool IsExcused { get; set; }
        
        public DateTime? ExcuseDeadline { get; set; }
        public bool IsExpired { get; set; }
    }

    public class ExcusableAttendanceDto
    {
        public int AttendanceRecordId { get; set; }
        public int SessionId { get; set; }
        
        public string? CourseName { get; set; }
        public string? CourseCode { get; set; }
        public string? TeacherName { get; set; }
        public string? SessionType { get; set; }
        
        public DateTime SessionDate { get; set; }
        public DateTime SessionStartTime { get; set; }
        public DateTime SessionEndTime { get; set; }
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
        
        public bool IsPresent { get; set; }
        public bool IsLocationValid { get; set; }
        public bool IsExcused { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public string? AttendanceFailureReason { get; set; }
        
        public bool HasExcuse { get; set; }
        public int? ExcuseId { get; set; }
        public string? ExcuseStatus { get; set; }
        
        public DateTime ExcuseDeadline { get; set; }
        public int RemainingDays { get; set; }
        public bool IsExpired { get; set; }
    }

    public class BulkExcuseActionDto
    {
        [Required(ErrorMessage = "En az bir mazeret ID'si belirtilmelidir.")]
        [MinLength(1, ErrorMessage = "En az bir mazeret ID'si belirtilmelidir.")]
        public List<int> ExcuseIds { get; set; } = new();

        [StringLength(2000, ErrorMessage = "Red gerekçesi en fazla 2000 karakter olabilir.")]
        public string? RejectionReason { get; set; }
    }

    public class ExcuseSummaryDto
    {
        public int TotalCount { get; set; }
        public int PendingCount { get; set; }
        public int ApprovedCount { get; set; }
        public int RejectedCount { get; set; }
    }
}
