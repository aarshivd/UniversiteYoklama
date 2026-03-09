using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    // =========================================================================
    // ŞABLON EXPORT DTOs
    // =========================================================================

    /// <summary>
    /// Bir dönemin tüm ders ve oturum şablonlarını temsil eder
    /// Admin'in eski dönemden ders programı şablonu çekmesi için kullanılır
    /// </summary>
    public class SemesterCourseTemplatesDto
    {
        public int SemesterId { get; set; }
        public string SemesterName { get; set; } = string.Empty;
        public int CourseCount { get; set; }
        public List<CourseTemplateDto> Courses { get; set; } = new();
    }

    /// <summary>
    /// Bir dersin şablon bilgileri (oturumları ile birlikte)
    /// </summary>
    public class CourseTemplateDto
    {
        public int OriginalCourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public int? TeacherId { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty;
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
        public int? TheoreticalAbsenceLimitPercentage { get; set; }
        public int? PracticalAbsenceLimitPercentage { get; set; }
        public List<SessionTemplateExportDto> SessionTemplates { get; set; } = new();
    }

    /// <summary>
    /// Bir oturum şablonunun export bilgileri
    /// </summary>
    public class SessionTemplateExportDto
    {
        public int OriginalTemplateId { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public int DayOfWeek { get; set; }
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public string StartTime { get; set; } = string.Empty;  // "HH:mm"
        public string EndTime { get; set; } = string.Empty;    // "HH:mm"
    }

    // =========================================================================
    // BATCH VALIDATION REQUEST DTOs
    // =========================================================================

    /// <summary>
    /// Toplu doğrulama isteği - Taslak derslerin çakışma kontrolü
    /// </summary>
    public class BatchValidationRequestDto
    {
        [Required(ErrorMessage = "Hedef dönem gereklidir")]
        public int TargetSemesterId { get; set; }

        [Required(ErrorMessage = "En az bir ders gereklidir")]
        [MinLength(1, ErrorMessage = "En az bir ders gereklidir")]
        public List<DraftCourseDto> Courses { get; set; } = new();

        /// <summary>
        /// Düzenlenen mevcut oturum şablonlarının ID listesi.
        /// Phase 2 çakışma kontrolünde bu şablonlar atlanır (self-conflict önleme).
        /// </summary>
        public List<int>? ExcludeTemplateIds { get; set; }
    }

    /// <summary>
    /// Taslak ders - henüz veritabanına kaydedilmemiş ders bilgisi
    /// </summary>
    public class DraftCourseDto
    {
        [Required(ErrorMessage = "Geçici kimlik gereklidir")]
        public string TempId { get; set; } = string.Empty;

        /// <summary>Mevcut ders ID'si (güncelleme durumunda, yeni ders için null)</summary>
        public int? OriginalCourseId { get; set; }

        [Required(ErrorMessage = "Ders adı gereklidir")]
        [StringLength(100, MinimumLength = 2, ErrorMessage = "Ders adı 2-100 karakter olmalıdır")]
        public string CourseName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ders kodu gereklidir")]
        [StringLength(20, MinimumLength = 2, ErrorMessage = "Ders kodu 2-20 karakter olmalıdır")]
        public string CourseCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Öğretmen gereklidir")]
        public int TeacherId { get; set; }

        [Range(0, 100)]
        public int? TheoreticalAbsenceLimit { get; set; }

        [Range(0, 100)]
        public int? PracticalAbsenceLimit { get; set; }

        [Range(0, 100)]
        public int? TheoreticalAbsenceLimitPercentage { get; set; }

        [Range(0, 100)]
        public int? PracticalAbsenceLimitPercentage { get; set; }

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir")]
        [MinLength(1, ErrorMessage = "En az bir oturum şablonu gereklidir")]
        public List<DraftSessionTemplateDto> SessionTemplates { get; set; } = new();
    }

    /// <summary>
    /// Taslak oturum şablonu - henüz veritabanına kaydedilmemiş oturum bilgisi
    /// </summary>
    public class DraftSessionTemplateDto
    {
        [Required(ErrorMessage = "Geçici kimlik gereklidir")]
        public string TempId { get; set; } = string.Empty;

        /// <summary>Mevcut oturum şablonu ID'si (güncelleme durumunda, yeni için null)</summary>
        public int? OriginalTemplateId { get; set; }

        [Required(ErrorMessage = "Oturum tipi gereklidir")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum tipi 'Theoretical' veya 'Practical' olmalıdır")]
        public string SessionType { get; set; } = string.Empty;

        [Required(ErrorMessage = "Gün gereklidir")]
        [Range(0, 6, ErrorMessage = "Gün 0-6 arasında olmalıdır")]
        public int DayOfWeek { get; set; }

        [Required(ErrorMessage = "Sınıf gereklidir")]
        public int ClassroomId { get; set; }

        [Required(ErrorMessage = "Başlangıç saati gereklidir")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string StartTime { get; set; } = string.Empty;

        [Required(ErrorMessage = "Bitiş saati gereklidir")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string EndTime { get; set; } = string.Empty;
    }

    // =========================================================================
    // VALIDATION RESULT DTOs
    // =========================================================================

    /// <summary>
    /// Toplu doğrulama sonucu - çakışma raporu
    /// </summary>
    public class BatchValidationResultDto
    {
        public bool IsValid { get; set; }
        public int TotalCourses { get; set; }
        public int TotalSessions { get; set; }
        public int ConflictCount { get; set; }
        public int WarningCount { get; set; }
        public List<BatchConflictDto> Conflicts { get; set; } = new();
    }

    /// <summary>
    /// Tek bir çakışma detayı
    /// </summary>
    public class BatchConflictDto
    {
        /// <summary>TeacherOverlap veya ClassroomOverlap</summary>
        public string ConflictType { get; set; } = string.Empty;

        /// <summary>Error veya Warning</summary>
        public string Severity { get; set; } = "Error";

        /// <summary>İnsan tarafından okunabilir çakışma mesajı</summary>
        public string Message { get; set; } = string.Empty;

        // Çakışan taraf 1
        public string Course1TempId { get; set; } = string.Empty;
        public string Course1Name { get; set; } = string.Empty;
        public string Course1Code { get; set; } = string.Empty;
        public string Session1TempId { get; set; } = string.Empty;
        public string Session1Day { get; set; } = string.Empty;
        public string Session1Time { get; set; } = string.Empty;

        // Çakışan taraf 2 (null olabilir - mevcut DB kaydı ile çakışma durumunda)
        public string? Course2TempId { get; set; }
        public string? Course2Name { get; set; }
        public string? Course2Code { get; set; }
        public string? Session2TempId { get; set; }
        public string? Session2Day { get; set; }
        public string? Session2Time { get; set; }

        /// <summary>Çakışan kaynağın adı (öğretmen adı veya sınıf adı)</summary>
        public string ResourceName { get; set; } = string.Empty;
    }

    // =========================================================================
    // BATCH APPLY RESULT DTO
    // =========================================================================

    /// <summary>
    /// Toplu uygulama sonucu
    /// </summary>
    public class BatchApplyResultDto
    {
        public bool Success { get; set; }
        public int CoursesCreated { get; set; }
        public int CoursesUpdated { get; set; }
        public int SessionsCreated { get; set; }
        public int CourseSemesterAssignments { get; set; }
        public string? ErrorMessage { get; set; }
    }
}
