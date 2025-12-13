using System;
using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    /// <summary>
    /// Mazeret oluşturma isteği
    /// </summary>
    public class CreateExcuseDto
    {
        [Required]
        public int StudentId { get; set; }

        [Required]
        public int AttendanceRecordId { get; set; }

        [Required]
        [StringLength(2000, MinimumLength = 10, ErrorMessage = "Açıklama en az 10, en fazla 2000 karakter olmalıdır.")]
        public string Reason { get; set; }

        public string? FilePath { get; set; }
    }

    /// <summary>
    /// Mazeret durum güncelleme isteği
    /// </summary>
    public class UpdateExcuseStatusDto
    {
        [Required]
        public int ExcuseId { get; set; }

        [Required]
        public int Status { get; set; } // 0: Pending, 1: Approved, 2: Rejected

        public string? AdminResponse { get; set; }
    }

    /// <summary>
    /// Mazeret değerlendirme DTO
    /// </summary>
    public class ReviewExcuseDto
    {
        public bool IsApproved { get; set; }

        [StringLength(2000)]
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
        public string? SessionType { get; set; } // "Theoretical" / "Practical"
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
        public string? FilePath { get; set; }
        public string? Status { get; set; } // "Pending", "Approved", "Rejected"
        public DateTime SubmittedAt { get; set; }
        
        // Değerlendirme bilgileri
        public int? ReviewedBy { get; set; }
        public string? ReviewerName { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public string? AdminResponse { get; set; }
        public bool IsExcused { get; set; }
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
        public decimal? DistanceFromClassroom { get; set; }
        public string? AttendanceFailureReason { get; set; }
        
        // Mazeret durumu
        public bool HasExcuse { get; set; }
        public int? ExcuseId { get; set; }
        public string? ExcuseStatus { get; set; }
    }
}
