using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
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

        public int? TeacherId { get; set; }
    }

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

        public int? TeacherId { get; set; }
    }

    public class SingleSessionDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        
        public string SessionType { get; set; } = string.Empty;
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";
        
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public string Date => StartDateTime.ToString("yyyy-MM-dd");
        public string StartTime => StartDateTime.ToString("HH:mm");
        public string EndTime => EndDateTime.ToString("HH:mm");
        
        public int DayOfWeek => (int)StartDateTime.DayOfWeek;
        public string DayOfWeekName => GetDayOfWeekName();
        
        public int? TeacherId { get; set; }
        public string? TeacherName { get; set; }

        public string? Notes { get; set; }
        public bool IsOneTime { get; set; }
        public bool IsActive { get; set; }
        
        public bool IsPast { get; set; }
        public bool IsCurrentlyActive { get; set; }
        public bool IsUpcoming { get; set; }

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
