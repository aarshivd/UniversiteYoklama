using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    /// <summary>
    /// Ders oluşturma isteği
    /// NOT: DepartmentId otomatik olarak Admin'in bölümünden alınır
    /// </summary>
    public class CreateCourseDto
    {
        [Required(ErrorMessage = "Ders adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Ders adı en fazla 100 karakter olabilir.")]
        public string CourseName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ders kodu gereklidir.")]
        [StringLength(20, ErrorMessage = "Ders kodu en fazla 20 karakter olabilir.")]
        public string CourseCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Öğretmen seçimi gereklidir.")]
        public int TeacherId { get; set; }

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir.")]
        [MinLength(1, ErrorMessage = "En az bir oturum şablonu eklemelisiniz.")]
        public List<CreateSessionTemplateDto> SessionTemplates { get; set; } = new();

        public AbsenceLimitsDto? AbsenceLimits { get; set; }
    }

    /// <summary>
    /// Ders güncelleme isteği
    /// </summary>
    public class UpdateCourseDto
    {
        [Required(ErrorMessage = "Ders adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Ders adı en fazla 100 karakter olabilir.")]
        public string CourseName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ders kodu gereklidir.")]
        [StringLength(20, ErrorMessage = "Ders kodu en fazla 20 karakter olabilir.")]
        public string CourseCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Öğretmen seçimi gereklidir.")]
        public int TeacherId { get; set; }

        [Required(ErrorMessage = "En az bir oturum şablonu gereklidir.")]
        [MinLength(1, ErrorMessage = "En az bir oturum şablonu eklemelisiniz.")]
        public List<CreateSessionTemplateDto> SessionTemplates { get; set; } = new();

        public AbsenceLimitsDto? AbsenceLimits { get; set; }
    }

    /// <summary>
    /// Ders detay bilgisi (Response)
    /// NOT: DayOfWeek, StartTime, EndTime kaldırıldı - Bu bilgiler SessionTemplates içinde
    /// </summary>
    public class CourseDto
    {
        public int Id { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        
        // Öğretmen bilgileri
        public int? TeacherId { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        
        // Bölüm bilgileri
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        
        // Ders türü ve limitler
        public string CourseType { get; set; } = string.Empty;
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
        public int? TheoreticalAbsenceLimitPercentage { get; set; }
        public int? PracticalAbsenceLimitPercentage { get; set; }
        
        // İstatistikler
        public int StudentCount { get; set; }
        public int TotalSessionCount { get; set; }
        public int TheoreticalSessionCount { get; set; }
        public int PracticalSessionCount { get; set; }
        
        // Durum
        public bool IsActive { get; set; }
        public DateTime CreatedDate { get; set; }
        
        // Oturum bilgileri
        public List<SessionTemplateDto> SessionTemplates { get; set; } = new();
        public List<SingleSessionDto> SingleSessions { get; set; } = new();
        
        // Özet bilgiler (Frontend için kullanışlı)
        public string ScheduleSummary { get; set; } = string.Empty; // Örn: "Pzt 09:00-10:30, Çar 14:00-15:30"
    }

    /// <summary>
    /// Ders listesi için özet DTO
    /// </summary>
    public class CourseListItemDto
    {
        public int Id { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string? DepartmentName { get; set; }
        public string CourseType { get; set; } = string.Empty;
        public int StudentCount { get; set; }
        public int SessionCount { get; set; }
        public string ScheduleSummary { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    /// <summary>
    /// Devamsızlık limitleri (sayısal veya yüzdelik)
    /// </summary>
    public class AbsenceLimitsDto
    {
        // Sayısal limitler
        [Range(0, 500, ErrorMessage = "Teorik devamsızlık limiti 0-500 arasında olmalıdır.")]
        public int? TheoreticalAbsenceLimit { get; set; }

        [Range(0, 500, ErrorMessage = "Uygulama devamsızlık limiti 0-500 arasında olmalıdır.")]
        public int? PracticalAbsenceLimit { get; set; }

        // Yüzdelik limitler
        [Range(0, 100, ErrorMessage = "Teorik devamsızlık yüzdesi 0-100 arasında olmalıdır.")]
        public int? TheoreticalAbsenceLimitPercentage { get; set; }

        [Range(0, 100, ErrorMessage = "Uygulama devamsızlık yüzdesi 0-100 arasında olmalıdır.")]
        public int? PracticalAbsenceLimitPercentage { get; set; }
    }

    /// <summary>
    /// Öğrenci derse atama isteği
    /// </summary>
    public class AssignStudentToCourseDto
    {
        [Required(ErrorMessage = "Öğrenci ID gereklidir.")]
        public int StudentId { get; set; }

        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
    }

    /// <summary>
    /// Toplu öğrenci atama isteği
    /// </summary>
    public class BulkAssignStudentsDto
    {
        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
        
        [Required(ErrorMessage = "En az bir öğrenci seçilmelidir.")]
        [MinLength(1, ErrorMessage = "En az bir öğrenci seçilmelidir.")]
        public List<int> StudentIds { get; set; } = new();
    }

    /// <summary>
    /// Toplu atama sonucu
    /// </summary>
    public class BulkAssignResultDto
    {
        public int TotalRows { get; set; }
        public int Assigned { get; set; }
        public int Reactivated { get; set; }
        public int AlreadyAssigned { get; set; }
        public int SuccessCount { get; set; }
        public int FailCount { get; set; }
        public List<FailedRowDto> FailedRows { get; set; } = new();
        public List<string> Messages { get; set; } = new();
    }

    /// <summary>
    /// Başarısız atama satırı
    /// </summary>
    public class FailedRowDto
    {
        public int Row { get; set; }
        public string? StudentNumber { get; set; }
        public string? Email { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public string Reason { get; set; } = string.Empty;
    }

    /// <summary>
    /// Öğrenciyi dersten çıkarma isteği
    /// </summary>
    public class RemoveStudentFromCourseDto
    {
        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
        
        [Required(ErrorMessage = "Öğrenci ID gereklidir.")]
        public int StudentId { get; set; }
    }
}