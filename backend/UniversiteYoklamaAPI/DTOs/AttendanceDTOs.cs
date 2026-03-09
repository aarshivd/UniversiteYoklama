using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    /// <summary>
    /// Yoklama başlatma isteği - Sadeleştirilmiş
    /// Ders ve sınıf bilgisi SessionTemplate'den otomatik alınır
    /// </summary>
    public class StartAttendanceDto
    {
        [Required(ErrorMessage = "Oturum şablonu ID gereklidir.")]
        public int SessionTemplateId { get; set; }

        [Required(ErrorMessage = "Yoklama süresi gereklidir.")]
        [Range(5, 120, ErrorMessage = "Yoklama süresi 5 ile 120 dakika arasında olmalıdır.")]
        public int DurationMinutes { get; set; } = 15;
    }

    /// <summary>
    /// Yaklaşan oturum bilgisi (öğretmen için)
    /// </summary>
    public class UpcomingSessionDto
    {
        public int SessionTemplateId { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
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
    }

    /// <summary>
    /// QR yenileme sonucu
    /// </summary>
    public class RefreshQrResultDto
    {
        public bool Success { get; set; }
        public string? ErrorMessage { get; set; }
        public string? NewQrCodeData { get; set; }
        public string? NewSessionCode { get; set; }
        public DateTime? ExpiresAt { get; set; }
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
    }

    /// <summary>
    /// Yoklama işareti için DTO
    /// </summary>
    public class MarkAttendanceDto
    {
        public int SessionId { get; set; }
        public int StudentId { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }

    /// <summary>
    /// Yoklama giriş isteği
    /// </summary>
    public class AttendanceSubmitDto
    {
        public int SessionId { get; set; }
        public int StudentId { get; set; }
        public string SessionCode { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }

    /// <summary>
    /// Yoklama giriş yanıtı
    /// </summary>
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
    }

    /// <summary>
    /// Oturum sonlandırma isteği
    /// </summary>
    public class FinalizeSessionDto
    {
        public int SessionId { get; set; }
        public int TeacherId { get; set; }
    }

    /// <summary>
    /// Yoklama oturumu detayları
    /// </summary>
    public class AttendanceSessionDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; }
        public string CourseCode { get; set; }
        public int? ClassroomId { get; set; } // NULLABLE - eski kayıtlar için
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
        public bool CanStartAttendance { get; set; } // Ders saati gelmiş mi?
        public string SessionType { get; set; } = ""; // "Theoretical" veya "Practical"
        public DateTime CreatedDate { get; set; }
    }

    public class QrCodeDataDto
    {
        public int SessionId { get; set; }
        public int CourseId { get; set; }
        public required string SessionCode { get; set; }
        public DateTime Timestamp { get; set; }
        public required string Token { get; set; }
    }

    /// <summary>
    /// Yoklama kaydı detayları
    /// </summary>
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

        /// <summary>
        /// Yoklama durumu açıklama (Türkçe)
        /// Örnek: "Zamanında Katıldı", "Geç Kaldı (15 dk)", "Katılmadı"
        /// </summary>
        public string AttendanceStatus { get; set; } = "Bilinmiyor";

        /// <summary>
        /// ✅ NEW: Detaylı yoklama durumu enum değeri
        /// Late arrival tracking için kullanılır
        /// </summary>
        public int? StatusCode { get; set; }

        /// <summary>
        /// Enum değerinin string karşılığı
        /// </summary>
        public string? StatusText { get; set; }

        public int AttemptCount { get; set; }
        public string? LastFailureReason { get; set; }
    }

    /// <summary>
    /// Öğrenci yoklama geçmişi DTO
    /// </summary>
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

        /// <summary>
        /// Yoklama durumu açıklama (Türkçe)
        /// </summary>
        public string AttendanceStatus { get; set; } = "Bilinmiyor";

        /// <summary>
        /// ✅ NEW: Detaylı yoklama durumu enum değeri
        /// </summary>
        public int? StatusCode { get; set; }

        /// <summary>
        /// Geç kalma süresi (dakika) - eğer geç kaldıysa
        /// </summary>
        public int? MinutesLate { get; set; }
    }

    /// <summary>
    /// Oturum bilgi DTO
    /// </summary>
    public class SessionInfoDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; }
        public string ClassroomName { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
    }

    /// <summary>
    /// Yoklama deneme DTO
    /// </summary>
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

    /// <summary>
    /// Canlı oturum bilgisi (öğretmen için polling)
    /// </summary>
    public class LiveSessionDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = "";
        public string CourseCode { get; set; } = "";
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = "";
        public string SessionType { get; set; } = "";
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public bool IsActive { get; set; }
        public string QrCodeData { get; set; } = "";
        public string SessionCode { get; set; } = "";
        public DateTime QrCodeExpiry { get; set; }
        public int ValidityDurationMinutes { get; set; }
        public int TotalStudents { get; set; }
        public int PresentCount { get; set; }
        public int AbsentCount { get; set; }
        public List<AttendedStudentDto> AttendedStudents { get; set; } = new();
        public List<NotAttendedStudentDto> NotAttendedStudents { get; set; } = new();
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
    }

    public class NotAttendedStudentDto
    {
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = "";
        public string FullName { get; set; } = "";
    }

    /// <summary>
    /// Öğretmen yoklama doğrulama isteği
    /// </summary>
    public class FinalizeAttendanceDto
    {
        /// <summary>Öğretmenin onayladığı öğrenci ID'leri</summary>
        public List<int> VerifiedStudentIds { get; set; } = new();
    }

    /// <summary>
    /// Yoklama doğrulama sonucu
    /// </summary>
    public class FinalizeAttendanceResultDto
    {
        public int VerifiedCount { get; set; }
        public int RejectedCount { get; set; }
        public int AbsentCount { get; set; }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ADMIN ATTENDANCE MANAGEMENT DTOs
    // ═══════════════════════════════════════════════════════════════════════════

    /// <summary>
    /// Admin tarafından tekil yoklama kaydı güncelleme
    /// </summary>
    public class AdminUpdateAttendanceItemDto
    {
        [Required]
        public int RecordId { get; set; }

        [Required]
        public Models.AttendanceStatus NewStatus { get; set; }

        /// <summary>Admin açıklaması (opsiyonel)</summary>
        [StringLength(500)]
        public string? Reason { get; set; }
    }

    /// <summary>
    /// Admin toplu yoklama güncelleme isteği
    /// </summary>
    public class AdminBulkUpdateAttendanceDto
    {
        [Required]
        public int SessionId { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "En az bir güncelleme gereklidir.")]
        public List<AdminUpdateAttendanceItemDto> Updates { get; set; } = new();
    }

    /// <summary>
    /// Admin yoklama güncelleme sonucu
    /// </summary>
    public class AdminAttendanceUpdateResultDto
    {
        public int UpdatedCount { get; set; }
        public int FailedCount { get; set; }
        public List<string> Errors { get; set; } = new();
    }
}