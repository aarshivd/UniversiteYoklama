using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    /// <summary>
    /// Oturum şablonu oluşturma isteği
    /// DayOfWeek: 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
    /// </summary>
    public class CreateSessionTemplateDto
    {
        [Required(ErrorMessage = "Oturum türü gereklidir.")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum türü 'Theoretical' veya 'Practical' olmalıdır.")]
        public string SessionType { get; set; } = "Theoretical";
        
        [Required(ErrorMessage = "Gün seçimi gereklidir.")]
        [Range(0, 6, ErrorMessage = "Gün 0-6 arasında olmalıdır (0=Pazar, 6=Cumartesi).")]
        public int DayOfWeek { get; set; }
        
        [Required(ErrorMessage = "Sınıf seçimi gereklidir.")]
        public int ClassroomId { get; set; }
        
        [Required(ErrorMessage = "Başlangıç saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string StartTime { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Bitiş saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string EndTime { get; set; } = string.Empty;
    }

    /// <summary>
    /// Oturum şablonu detay bilgisi (Response)
    /// </summary>
    public class SessionTemplateDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        
        // Sınıf bilgileri
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        
        // Oturum bilgileri
        public string SessionType { get; set; } = string.Empty;
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";
        
        // Zaman bilgileri (DayOfWeek: 0-6)
        public int DayOfWeek { get; set; }
        public string DayOfWeekName => GetDayOfWeekName();
        public string StartTime { get; set; } = string.Empty; // "HH:mm" format
        public string EndTime { get; set; } = string.Empty;   // "HH:mm" format
        
        public bool IsActive { get; set; }

        /// <summary>
        /// DayOfWeek değerini Türkçe gün adına çevirir
        /// Standart: 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
        /// </summary>
        private string GetDayOfWeekName()
        {
            return DayOfWeek switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "Salı",
                3 => "Çarşamba",
                4 => "Perşembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmeyen"
            };
        }
    }

    /// <summary>
    /// Yoklama oturumu başlatma isteği
    /// </summary>
    public class StartSessionDto
    {
        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
        
        [Required(ErrorMessage = "Sınıf ID gereklidir.")]
        public int ClassroomId { get; set; }
        
        [Required(ErrorMessage = "Oturum türü gereklidir.")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum türü 'Theoretical' veya 'Practical' olmalıdır.")]
        public string SessionType { get; set; } = "Theoretical";
        
        [Range(1, 120, ErrorMessage = "QR kod geçerlilik süresi 1-120 dakika arasında olmalıdır.")]
        public int ValidityDurationMinutes { get; set; } = 15;
    }

    #region Haftalık Program DTO'ları

    /// <summary>
    /// Haftalık program ana DTO
    /// Öğrenci, Öğretmen veya Admin için
    /// </summary>
    public class WeeklyScheduleDto
    {
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string UserRole { get; set; } = string.Empty;
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public List<ScheduleDayDto> Days { get; set; } = new();
        
        /// <summary>
        /// Toplam haftalık oturum sayısı
        /// </summary>
        public int TotalSessionCount => Days.Sum(d => d.Sessions.Count);
    }

    /// <summary>
    /// Haftanın bir gününün programı
    /// </summary>
    public class ScheduleDayDto
    {
        /// <summary>
        /// Gün (0-6): 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
        /// </summary>
        public int DayOfWeek { get; set; }
        public string DayName { get; set; } = string.Empty;
        public List<ScheduleSessionDto> Sessions { get; set; } = new();
        
        /// <summary>
        /// O gün için toplam oturum sayısı
        /// </summary>
        public int SessionCount => Sessions.Count;
    }

    /// <summary>
    /// Programdaki bir oturum
    /// </summary>
    public class ScheduleSessionDto
    {
        public int SessionTemplateId { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public string SessionType { get; set; } = string.Empty;
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";
        public int? TeacherId { get; set; }
        public string? TeacherName { get; set; }
    }

    #endregion

    #region Genişletilmiş Oturum DTO'ları

    /// <summary>
    /// Genişletilmiş oturum DTO
    /// Tarih aralığına göre tüm oturumları listeler (şablondan türetilmiş + tek seferlik)
    /// </summary>
    public class ExpandedSessionDto
    {
        internal static Func<DateTime> LocalNow = () => DateTime.Now;

        /// <summary>
        /// Benzersiz tanımlayıcı (frontend için)
        /// Format: "template_{TemplateId}_{Date}" veya "single_{SingleSessionId}"
        /// </summary>
        public string Id { get; set; } = string.Empty;
        
        // Ders bilgileri
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public int? TeacherId { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        
        // Sınıf bilgileri
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        
        // Oturum bilgileri
        public string SessionType { get; set; } = string.Empty;
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";
        
        // Zaman bilgileri
        public DateTime Date { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        
        // Kaynak bilgisi
        public bool IsOneTime { get; set; }
        public int? TemplateId { get; set; }
        public int? SingleSessionId { get; set; }
        public string? Notes { get; set; }

        // Override bilgisi (haftalık istisna)
        public bool HasOverride { get; set; }
        public int? OverrideId { get; set; }

        // Durum bilgileri
        public bool IsPast => EndDateTime < LocalNow();
        public bool IsCurrentlyActive => StartDateTime <= LocalNow() && EndDateTime >= LocalNow();
        public bool IsUpcoming => StartDateTime > LocalNow();
    }

    /// <summary>
    /// Çakışma kontrolü sonucu
    /// </summary>
    public class ConflictCheckResult
    {
        public bool HasConflict { get; set; }
        public List<string> ConflictMessages { get; set; } = new();
        public List<ConflictDetailDto> ConflictDetails { get; set; } = new();
    }

    /// <summary>
    /// Çakışma detayı
    /// </summary>
    public class ConflictDetailDto
    {
        public string ConflictType { get; set; } = string.Empty; // "Teacher" veya "Classroom"
        public int ConflictingCourseId { get; set; }
        public string ConflictingCourseName { get; set; } = string.Empty;
        public string ConflictingTime { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
    }

    #endregion
}