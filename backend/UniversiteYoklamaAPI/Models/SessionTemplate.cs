using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Haftalık tekrarlayan oturum şablonu
    /// Her hafta aynı gün ve saatte gerçekleşen dersler için kullanılır
    /// 
    /// DayOfWeek Standardı: .NET DayOfWeek enum ile uyumlu
    /// 0 = Pazar (Sunday)
    /// 1 = Pazartesi (Monday)
    /// 2 = Salı (Tuesday)
    /// 3 = Çarşamba (Wednesday)
    /// 4 = Perşembe (Thursday)
    /// 5 = Cuma (Friday)
    /// 6 = Cumartesi (Saturday)
    /// </summary>
    public class SessionTemplate
    {
        [Key]
        public int Id { get; set; }
        
        /// <summary>
        /// Bağlı olduğu ders
        /// </summary>
        [Required]
        public int CourseId { get; set; }
        
        /// <summary>
        /// Oturumun yapılacağı sınıf
        /// Her oturum farklı sınıfta olabilir
        /// </summary>
        [Required]
        public int ClassroomId { get; set; }
        
        /// <summary>
        /// Oturum türü: "Theoretical" veya "Practical"
        /// </summary>
        [Required]
        [StringLength(20)]
        public string SessionType { get; set; } = "Theoretical";
        
        /// <summary>
        /// Haftanın günü (0-6)
        /// 0=Pazar, 1=Pazartesi, 2=Salı, 3=Çarşamba, 4=Perşembe, 5=Cuma, 6=Cumartesi
        /// </summary>
        [Required]
        [Range(0, 6, ErrorMessage = "DayOfWeek 0-6 arasında olmalıdır.")]
        public int DayOfWeek { get; set; }
        
        /// <summary>
        /// Oturum başlangıç saati
        /// </summary>
        [Required]
        public TimeSpan StartTime { get; set; }
        
        /// <summary>
        /// Oturum bitiş saati
        /// </summary>
        [Required]
        public TimeSpan EndTime { get; set; }
        
        public bool IsActive { get; set; } = true;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
        
        /// <summary>
        /// Oturumu oluşturan kullanıcı
        /// </summary>
        public int CreatedBy { get; set; }

        // Navigation Properties
        [ForeignKey("CourseId")]
        public virtual Course? Course { get; set; }
        
        [ForeignKey("ClassroomId")]
        public virtual Classroom? Classroom { get; set; }
        
        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }

        #region Helper Methods

        /// <summary>
        /// DayOfWeek değerini Türkçe gün adına çevirir
        /// .NET DayOfWeek: 0=Pazar, 1=Pazartesi, 2=Salı, 3=Çarşamba, 4=Perşembe, 5=Cuma, 6=Cumartesi
        /// </summary>
        public string GetDayName()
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

        /// <summary>
        /// Oturum süresini dakika olarak hesaplar
        /// </summary>
        public int GetDurationMinutes()
        {
            return (int)(EndTime - StartTime).TotalMinutes;
        }

        /// <summary>
        /// Belirtilen tarih için bu şablonun uygulanıp uygulanmayacağını kontrol eder
        /// </summary>
        public bool AppliesToDate(DateTime date)
        {
            return (int)date.DayOfWeek == DayOfWeek && IsActive;
        }

        /// <summary>
        /// Belirtilen tarih için oturum başlangıç DateTime'ını döndürür
        /// </summary>
        public DateTime GetStartDateTime(DateTime date)
        {
            return date.Date.Add(StartTime);
        }

        /// <summary>
        /// Belirtilen tarih için oturum bitiş DateTime'ını döndürür
        /// </summary>
        public DateTime GetEndDateTime(DateTime date)
        {
            return date.Date.Add(EndTime);
        }

        #endregion
    }
}