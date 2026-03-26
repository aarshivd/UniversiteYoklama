using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    // ═══════════════════════════════════════════════════════════════════════════════
    // SEMESTER DTOs - Dönem Veri Transfer Nesneleri
    // ═══════════════════════════════════════════════════════════════════════════════

    /// <summary>
    /// Dönem bilgisi (Response)
    /// </summary>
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
        public string Status { get; set; } = string.Empty; // "Aktif", "Gelecek", "Geçmiş"
        public DateTime CreatedDate { get; set; }
        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }
    }

    /// <summary>
    /// Dönem listesi özeti
    /// </summary>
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
        public DateTime? MidtermStartDate { get; set; }
        public DateTime? MidtermEndDate { get; set; }
        public DateTime? FinalStartDate { get; set; }
        public DateTime? FinalEndDate { get; set; }
        public DateTime? MakeupStartDate { get; set; }
        public DateTime? MakeupEndDate { get; set; }
    }

    /// <summary>
    /// Dönem oluşturma (Request)
    /// </summary>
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

        // Opsiyonel - isim otomatik olarak kod olarak da kullanılabilir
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

    /// <summary>
    /// Dönem güncelleme (Request)
    /// </summary>
    public class UpdateSemesterDto
    {
        [Required(ErrorMessage = "Dönem adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Dönem adı en fazla 100 karakter olabilir.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Başlangıç tarihi gereklidir.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Bitiş tarihi gereklidir.")]
        public DateTime EndDate { get; set; }

        // Opsiyonel - isim otomatik olarak kod olarak da kullanılabilir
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

    /// <summary>
    /// Dersleri döneme atama (Request)
    /// </summary>
    public class AssignCoursesToSemesterDto
    {
        [Required(ErrorMessage = "Dönem ID gereklidir.")]
        public int SemesterId { get; set; }

        [Required(ErrorMessage = "En az bir ders seçilmelidir.")]
        [MinLength(1, ErrorMessage = "En az bir ders seçilmelidir.")]
        public List<int> CourseIds { get; set; } = new();
    }

    /// <summary>
    /// Ders-Dönem ilişkisi güncelleme
    /// </summary>
    public class UpdateCourseSemesterDto
    {
        [Required]
        public int CourseId { get; set; }

        [Required]
        public int SemesterId { get; set; }

        public bool IsActive { get; set; } = true;
    }

    /// <summary>
    /// Dönem filtresi
    /// </summary>
    public class SemesterFilterDto
    {
        public int? SemesterId { get; set; }
        public bool? IsCurrent { get; set; }
        public string? AcademicYear { get; set; }
        public bool? IsActive { get; set; }
    }

    /// <summary>
    /// Dönem bazlı ders listesi
    /// </summary>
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

    /// <summary>
    /// Toplu atama sonucu
    /// </summary>
    public class SemesterAssignmentResultDto
    {
        public int TotalRequested { get; set; }
        public int SuccessCount { get; set; }
        public int AlreadyAssignedCount { get; set; }
        public int FailedCount { get; set; }
        public List<string> Messages { get; set; } = new();
    }
}
