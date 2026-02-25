using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    /// <summary>
    /// Tek seferlik oturum oluşturma isteği
    /// </summary>
    public class CreateSingleSessionDto
    {
        [Required(ErrorMessage = "Oturum türü gereklidir.")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum türü 'Theoretical' veya 'Practical' olmalıdır.")]
        public string SessionType { get; set; } = "Theoretical";
        
        [Required(ErrorMessage = "Tarih gereklidir.")]
        [RegularExpression(@"^\d{4}-\d{2}-\d{2}$", ErrorMessage = "Geçerli tarih formatı: YYYY-MM-DD")]
        public string Date { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Sınıf seçimi gereklidir.")]
        public int ClassroomId { get; set; }
        
        [Required(ErrorMessage = "Başlangıç saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string StartTime { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Bitiş saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string EndTime { get; set; } = string.Empty;
        
        [StringLength(500, ErrorMessage = "Notlar en fazla 500 karakter olabilir.")]
        public string? Notes { get; set; }

        /// <summary>
        /// Oturum öğretmeni (opsiyonel, belirtilmezse dersin öğretmeni kullanılır)
        /// </summary>
        public int? TeacherId { get; set; }
    }

    /// <summary>
    /// Tek seferlik oturum güncelleme isteği
    /// </summary>
    public class UpdateSingleSessionDto
    {
        [Required(ErrorMessage = "Oturum türü gereklidir.")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum türü 'Theoretical' veya 'Practical' olmalıdır.")]
        public string SessionType { get; set; } = "Theoretical";
        
        [Required(ErrorMessage = "Tarih gereklidir.")]
        [RegularExpression(@"^\d{4}-\d{2}-\d{2}$", ErrorMessage = "Geçerli tarih formatı: YYYY-MM-DD")]
        public string Date { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Sınıf seçimi gereklidir.")]
        public int ClassroomId { get; set; }
        
        [Required(ErrorMessage = "Başlangıç saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string StartTime { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Bitiş saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string EndTime { get; set; } = string.Empty;
        
        [StringLength(500, ErrorMessage = "Notlar en fazla 500 karakter olabilir.")]
        public string? Notes { get; set; }

        /// <summary>
        /// Oturum öğretmeni (opsiyonel, belirtilmezse dersin öğretmeni kullanılır)
        /// </summary>
        public int? TeacherId { get; set; }
    }

    /// <summary>
    /// Tek seferlik oturum detay bilgisi (Response)
    /// </summary>
    public class SingleSessionDto
    {
        internal static Func<DateTime> LocalNow = () => DateTime.Now;

        public int Id { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        
        // Sınıf bilgileri
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        
        // Oturum bilgileri
        public string SessionType { get; set; } = string.Empty;
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";
        
        // Zaman bilgileri
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public string Date => StartDateTime.ToString("yyyy-MM-dd");
        public string StartTime => StartDateTime.ToString("HH:mm");
        public string EndTime => EndDateTime.ToString("HH:mm");
        
        /// <summary>
        /// Gün (0-6): 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
        /// </summary>
        public int DayOfWeek => (int)StartDateTime.DayOfWeek;
        public string DayOfWeekName => GetDayOfWeekName();
        
        // Öğretmen bilgileri
        public int? TeacherId { get; set; }
        public string? TeacherName { get; set; }

        // Ek bilgiler
        public string? Notes { get; set; }
        public bool IsOneTime { get; set; }
        public bool IsActive { get; set; }
        
        // Durum bilgileri
        public bool IsPast => EndDateTime < LocalNow();
        public bool IsCurrentlyActive => StartDateTime <= LocalNow() && EndDateTime >= LocalNow();
        public bool IsUpcoming => StartDateTime > LocalNow();

        private string GetDayOfWeekName()
        {
            return DayOfWeek switch
            {
                0 => "Pazar", // C# DayOfWeek enum'unda 0 Pazar'dır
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
    /// Tek seferlik oturum listesi için özet DTO
    /// </summary>
    public class SingleSessionListItemDto
    {
        public int Id { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string SessionTypeName { get; set; } = string.Empty;
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public string DateFormatted => StartDateTime.ToString("dd.MM.yyyy");
        public string TimeRange => $"{StartDateTime:HH:mm} - {EndDateTime:HH:mm}";
        public bool IsActive { get; set; }
    }
}