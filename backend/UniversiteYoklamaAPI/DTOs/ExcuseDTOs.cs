using System;
using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    /// <summary>
    /// Mazeret oluşturma isteği
    /// NOT: StudentId JWT token'dan alınacak, DTO'da yer almıyor (güvenlik)
    /// </summary>
    public class CreateExcuseDto
    {
        [Required(ErrorMessage = "Yoklama kaydı ID'si zorunludur.")]
        public int AttendanceRecordId { get; set; }

        [StringLength(2000, MinimumLength = 0, ErrorMessage = "Açıklama en fazla 2000 karakter olmalıdır.")]
        public string Reason { get; set; } = string.Empty;

        /// <summary>
        /// Yüklenen dosya ID'leri (opsiyonel, max 5)
        /// Upload endpoint'ten dönen fileId değerleri
        /// </summary>
        public List<int>? FileIds { get; set; }
    }

    /// <summary>
    /// Mazeret dosyası bilgisi
    /// </summary>
    public class ExcuseFileDto
    {
        public int Id { get; set; }
        public string OriginalFileName { get; set; } = string.Empty;
        public long FileSize { get; set; }
        public string ContentType { get; set; } = string.Empty;
        public DateTime UploadedAt { get; set; }
    }

    /// <summary>
    /// Mazeret değerlendirme DTO (Admin için)
    /// </summary>
    public class ReviewExcuseDto
    {
        [Required(ErrorMessage = "Onay durumu belirtilmelidir.")]
        public bool IsApproved { get; set; }

        [StringLength(2000, ErrorMessage = "Admin yanıtı en fazla 2000 karakter olabilir.")]
        public string? AdminResponse { get; set; }
    }

    /// <summary>
    /// Mazeret detay bilgisi (Response)
    /// </summary>
    public class ExcuseDto
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string? StudentName { get; set; }
        public string? StudentNumber { get; set; }
        public int AttendanceRecordId { get; set; }
        
        // Yoklama oturum bilgileri
        public int SessionId { get; set; }
        public string? CourseName { get; set; }
        public string? CourseCode { get; set; }
        public string? TeacherName { get; set; }
        public string? SessionType { get; set; } // "Teorik" / "Uygulamalı"
        public DateTime SessionDate { get; set; }
        public DateTime SessionStartTime { get; set; }
        public DateTime SessionEndTime { get; set; }
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
        
        // Yoklama durumu
        public bool IsPresent { get; set; }
        public bool IsLocationValid { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public string? AttendanceStatus { get; set; } // "Katılmadı", "Sınıf Dışında", "Başarısız Giriş"
        public string? AttendanceFailureReason { get; set; }
        
        // Mazeret bilgileri
        public string? Reason { get; set; }
        public List<ExcuseFileDto> Files { get; set; } = new();
        public string? Status { get; set; } // "Pending", "Approved", "Rejected"
        public DateTime SubmittedAt { get; set; }
        
        // Değerlendirme bilgileri
        public int? ReviewedBy { get; set; }
        public string? ReviewerName { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public string? AdminResponse { get; set; }
        public bool IsExcused { get; set; }
        
        // Mazeret bildirme süresi bilgisi
        public DateTime? ExcuseDeadline { get; set; }
        public bool IsExpired { get; set; }
    }

    /// <summary>
    /// Öğrenci için mazeret bildirilebilir yoklama kaydı
    /// </summary>
    public class ExcusableAttendanceDto
    {
        public int AttendanceRecordId { get; set; }
        public int SessionId { get; set; }
        
        // Ders bilgileri
        public string? CourseName { get; set; }
        public string? CourseCode { get; set; }
        public string? TeacherName { get; set; }
        public string? SessionType { get; set; }
        
        // Oturum bilgileri
        public DateTime SessionDate { get; set; }
        public DateTime SessionStartTime { get; set; }
        public DateTime SessionEndTime { get; set; }
        public string? ClassroomName { get; set; }
        public string? BuildingName { get; set; }
        
        // Yoklama durumu
        public bool IsPresent { get; set; }
        public bool IsLocationValid { get; set; }
        public bool IsExcused { get; set; } // YENİ: Mazeretli mi?
        public decimal? DistanceFromClassroom { get; set; }
        public string? AttendanceFailureReason { get; set; }
        
        // Mazeret durumu
        public bool HasExcuse { get; set; }
        public int? ExcuseId { get; set; }
        public string? ExcuseStatus { get; set; }
        
        // Mazeret bildirme süresi bilgisi
        public DateTime ExcuseDeadline { get; set; }
        public int RemainingDays { get; set; }
        public bool IsExpired { get; set; }
    }

    /// <summary>
    /// Toplu mazeret onay/ret isteği (Admin için)
    /// </summary>
    public class BulkExcuseActionDto
    {
        [Required(ErrorMessage = "En az bir mazeret ID'si belirtilmelidir.")]
        [MinLength(1, ErrorMessage = "En az bir mazeret ID'si belirtilmelidir.")]
        public List<int> ExcuseIds { get; set; } = new();

        [StringLength(2000, ErrorMessage = "Red gerekçesi en fazla 2000 karakter olabilir.")]
        public string? RejectionReason { get; set; }
    }

    /// <summary>
    /// Mazeret listesi için özet DTO
    /// </summary>
    public class ExcuseSummaryDto
    {
        public int TotalCount { get; set; }
        public int PendingCount { get; set; }
        public int ApprovedCount { get; set; }
        public int RejectedCount { get; set; }
    }
}