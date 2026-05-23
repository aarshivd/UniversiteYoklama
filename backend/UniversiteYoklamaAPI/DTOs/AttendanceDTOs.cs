using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class StartAttendanceDto
    {
        [Required(ErrorMessage = "Oturum şablonu ID gereklidir.")]
        public int SessionTemplateId { get; set; }

        [Required(ErrorMessage = "Yoklama süresi gereklidir.")]
        [Range(5, 120, ErrorMessage = "Yoklama süresi 5 ile 120 dakika arasında olmalıdır.")]
        public int DurationMinutes { get; set; } = 15;
    }

    public class UpcomingSessionDto
    {
        public int SessionTemplateId { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public int DurationMinutes { get; set; }
        public int Tolerance { get; set; }
        public bool CanStart { get; set; }
        public double MinutesUntilStart { get; set; }
        public bool HasActiveSession { get; set; }
        public int? ActiveSessionId { get; set; }
        public bool IsFinalized { get; set; }

        public Guid? BlockGroupId { get; set; }
        public bool IsBlockMember { get; set; }
        public bool IsBlockOwner { get; set; }
        public byte? BlockSize { get; set; }
    }

    public class UpcomingExamSessionDto
    {
        public int ExamSessionId { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
        public string ExamType { get; set; } = string.Empty;
        public string ExamTypeName { get; set; } = string.Empty;
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public int DurationMinutes { get; set; }
        public bool IsReady { get; set; }
        public double MinutesUntilStart { get; set; }
        public bool HasActiveSession { get; set; }
        public int? ActiveSessionId { get; set; }
        public string? Notes { get; set; }
    }

    public class RefreshQrResultDto
    {
        public bool Success { get; set; }
        public string? ErrorMessage { get; set; }
        public string? NewQrCodeData { get; set; }
        public string? NewSessionCode { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public bool CooldownSkipped { get; set; }
    }

    public class SetAutoRefreshDto
    {
        public bool Enabled { get; set; }
    }

    public class SubmitAttendanceDto
    {
        [Required(ErrorMessage = "QR kod verisi gereklidir.")]
        public required string QrCodeData { get; set; }

        [Required(ErrorMessage = "Konum bilgisi gereklidir.")]
        [Range(-90, 90, ErrorMessage = "Enlem değeri geçersiz.")]
        public decimal LocationLatitude { get; set; }

        [Required(ErrorMessage = "Konum bilgisi gereklidir.")]
        [Range(-180, 180, ErrorMessage = "Boylam değeri geçersiz.")]
        public decimal LocationLongitude { get; set; }

        public bool? LocationMocked { get; set; }

        public double? LocationAccuracy { get; set; }
    }

    public class MarkAttendanceDto
    {
        public int SessionId { get; set; }
        public int StudentId { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }

    public class AttendanceSubmitDto
    {
        public int SessionId { get; set; }
        public int StudentId { get; set; }
        public string SessionCode { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }

    public class AttendanceResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; }
        public int SessionId { get; set; }
        public bool IsLocationValid { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public DateTime? AttendanceTime { get; set; }
        public string? FailureReason { get; set; }
        public DateTime Timestamp { get; set; }
        public SessionInfoDto SessionInfo { get; set; }

        public Guid? BlockGroupId { get; set; }
        public byte? BlockSize { get; set; }
        public List<BlockTimeRangeDto>? BlockTimeRanges { get; set; }
    }

    public class FinalizeSessionDto
    {
        public int SessionId { get; set; }
        public int TeacherId { get; set; }
    }

    public class AttendanceSessionDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; }
        public string CourseCode { get; set; }
        public int? ClassroomId { get; set; }
        public string ClassroomName { get; set; } = "";
        public string BuildingName { get; set; } = "";
        public int? TeacherId { get; set; }
        public string TeacherName { get; set; }
        public string SessionCode { get; set; }
        public string? QrCodeData { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public int ValidityDuration { get; set; }
        public int CodeValidityDuration { get; set; }
        public bool IsActive { get; set; }
        public int AttendeeCount { get; set; }
        public int EnrolledStudentsCount { get; set; }
        public int AttendedStudentsCount { get; set; }
        public double AttendanceRate { get; set; }
        public bool CanStartAttendance { get; set; }
        public string SessionType { get; set; } = "";
        public DateTime CreatedDate { get; set; }

        public Guid? BlockGroupId { get; set; }
        public int? BlockOwnerSessionId { get; set; }
        public byte? BlockSize { get; set; }
    }

    public class QrCodeDataDto
    {
        public int SessionId { get; set; }
        public int CourseId { get; set; }
        public required string SessionCode { get; set; }
        public DateTime Timestamp { get; set; }
        public required string Token { get; set; }
    }

    public class AttendanceRecordDto
    {
        public int Id { get; set; }
        public int SessionId { get; set; }
        public int StudentId { get; set; }
        public string StudentNumber { get; set; }
        public string StudentName { get; set; }
        public DateTime Timestamp { get; set; }
        public bool IsPresent { get; set; }
        public double? LocationLatitude { get; set; }
        public double? LocationLongitude { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool IsLocationValid { get; set; }
        public bool IsExcused { get; set; }
        public string? CourseName { get; set; }
        public string? SessionCode { get; set; }
        public DateTime? SessionDate { get; set; }
        public string? ExcuseReason { get; set; }

        public string AttendanceStatus { get; set; } = "Bilinmiyor";

        public int? StatusCode { get; set; }

        public string? StatusText { get; set; }

        public int AttemptCount { get; set; }
        public string? LastFailureReason { get; set; }

        public string MarkSource { get; set; } = "Qr";

        public string? MarkedByName { get; set; }

        public Guid? BlockGroupId { get; set; }
        public byte? BlockSize { get; set; }
        public List<BlockTimeRangeDto>? BlockTimeRanges { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }

        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class StudentAttendanceDto
    {
        public int Id { get; set; }
        public int SessionId { get; set; }
        public string CourseName { get; set; }
        public string CourseCode { get; set; }
        public DateTime SessionDate { get; set; }
        public string SessionType { get; set; }
        public string ClassroomName { get; set; }
        public string BuildingName { get; set; }
        public bool IsPresent { get; set; }
        public bool IsLocationValid { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public DateTime? Timestamp { get; set; }
        public bool IsExcused { get; set; }

        public string AttendanceStatus { get; set; } = "Bilinmiyor";

        public int? StatusCode { get; set; }

        public int? MinutesLate { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }
    }

    public class SessionInfoDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; }
        public string ClassroomName { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
    }

    public class AttendanceAttemptDto
    {
        public int Id { get; set; }
        public DateTime AttemptTime { get; set; }
        public decimal? LocationLatitude { get; set; }
        public decimal? LocationLongitude { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool IsLocationValid { get; set; }
        public bool IsSuccessful { get; set; }
        public string? FailureReason { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }
    }

    public class AttendanceReportDto
    {
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public int TotalSessions { get; set; }
        public int AttendedSessions { get; set; }
        public double AttendancePercentage { get; set; }
        public List<StudentAttendanceDto> Records { get; set; } = new List<StudentAttendanceDto>();
    }

    public class LiveSessionDto
    {
        public int Id { get; set; }

        public int SessionId { get; set; }

        public int CourseId { get; set; }
        public string CourseName { get; set; } = "";
        public string CourseCode { get; set; } = "";
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = "";
        public string SessionType { get; set; } = "";
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public bool IsActive { get; set; }

        public bool IsFinalized { get; set; }

        public string QrCodeData { get; set; } = "";
        public string SessionCode { get; set; } = "";
        public DateTime QrCodeExpiry { get; set; }
        public int ValidityDurationMinutes { get; set; }
        public int TotalStudents { get; set; }

        public bool AutoRefreshEnabled { get; set; }

        public int? ExamSessionId { get; set; }
        public string? ExamType { get; set; }

        public int TotalEnrolled { get; set; }

        public int PresentCount { get; set; }
        public int AbsentCount { get; set; }

        public double AttendanceRate { get; set; }

        public List<AttendedStudentDto> AttendedStudents { get; set; } = new();
        public List<NotAttendedStudentDto> NotAttendedStudents { get; set; } = new();

        public List<StudentAttendanceStatusDto> Students { get; set; } = new();

        public Guid? BlockGroupId { get; set; }
        public int? BlockOwnerSessionId { get; set; }
        public byte? BlockSize { get; set; }
        public List<BlockMemberDto> BlockMembers { get; set; } = new();
    }

    public class StudentAttendanceStatusDto
    {
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public bool IsPresent { get; set; }
        public DateTime? CheckinTime { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool IsLocationValid { get; set; }
        public int Status { get; set; }
        public string StatusText { get; set; } = string.Empty;
        public bool IsExcused { get; set; }
        public bool VerifiedByTeacher { get; set; }

        public string MarkSource { get; set; } = "Qr";
        public string? MarkedByName { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }

        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class AttendedStudentDto
    {
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = "";
        public string FullName { get; set; } = "";
        public DateTime AttendanceTime { get; set; }
        public string Status { get; set; } = "Present";
        public string? DeviceInfo { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool IsLocationValid { get; set; }

        public string MarkSource { get; set; } = "Qr";
        public string? MarkedByName { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }

        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class NotAttendedStudentDto
    {
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = "";
        public string FullName { get; set; } = "";
        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class FinalizeAttendanceDto
    {
        public List<int> VerifiedStudentIds { get; set; } = new();
    }

    public class FinalizeAttendanceResultDto
    {
        public int VerifiedCount { get; set; }
        public int RejectedCount { get; set; }
        public int AbsentCount { get; set; }
    }


    public class AdminUpdateAttendanceItemDto
    {
        [Required]
        public int RecordId { get; set; }

        [Required]
        public Models.AttendanceStatus NewStatus { get; set; }

        [StringLength(500)]
        public string? Reason { get; set; }
    }

    public class AdminBulkUpdateAttendanceDto
    {
        [Required]
        public int SessionId { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "En az bir güncelleme gereklidir.")]
        public List<AdminUpdateAttendanceItemDto> Updates { get; set; } = new();
    }

    public class AdminAttendanceUpdateResultDto
    {
        public int UpdatedCount { get; set; }
        public int FailedCount { get; set; }
        public List<string> Errors { get; set; } = new();
    }

    public class StartBlockAttendanceDto
    {
        [Required(ErrorMessage = "Oturum şablonları gereklidir.")]
        [MinLength(2, ErrorMessage = "Blok için en az 2 oturum seçilmelidir.")]
        [MaxLength(8, ErrorMessage = "Blok en fazla 8 oturumdan oluşabilir.")]
        public List<int> SessionTemplateIds { get; set; } = new();

        [Required(ErrorMessage = "Yoklama süresi gereklidir.")]
        [Range(5, 480, ErrorMessage = "Yoklama süresi 5 ile 480 dakika arasında olmalıdır.")]
        public int DurationMinutes { get; set; } = 90;
    }

    public class BlockMemberDto
    {
        public int SessionId { get; set; }
        public int? SessionTemplateId { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public bool IsOwner { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public bool IsFinalized { get; set; }
    }

    public class BlockTimeRangeDto
    {
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
    }

    public class BlockAttendanceSessionDto : AttendanceSessionDto
    {
        public List<BlockMemberDto> Members { get; set; } = new();
    }
}
