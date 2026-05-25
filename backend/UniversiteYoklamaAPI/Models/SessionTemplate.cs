using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class SessionTemplate
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        public int CourseId { get; set; }
        
        [Required]
        public int ClassroomId { get; set; }
        
        [Required]
        [StringLength(20)]
        public string SessionType { get; set; } = "Theoretical";
        
        [Required]
        [Range(0, 6, ErrorMessage = "DayOfWeek 0-6 arasÄ±nda olmalÄ±dÄ±r.")]
        public int DayOfWeek { get; set; }
        
        [Required]
        public TimeSpan StartTime { get; set; }
        
        [Required]
        public TimeSpan EndTime { get; set; }
        
        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
        
        public int CreatedBy { get; set; }

        [ForeignKey("CourseId")]
        public virtual Course? Course { get; set; }
        
        [ForeignKey("ClassroomId")]
        public virtual Classroom? Classroom { get; set; }
        
        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }

        #region Helper Methods

        [Obsolete("Use DayOfWeek + client-side i18n. Removed in next major.")]
        public string GetDayName()
        {
            return DayOfWeek switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "SalÄ±",
                3 => "Ã‡arÅŸamba",
                4 => "PerÅŸembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmeyen"
            };
        }

        public int GetDurationMinutes()
        {
            return (int)(EndTime - StartTime).TotalMinutes;
        }

        public bool AppliesToDate(DateTime date)
        {
            return (int)date.DayOfWeek == DayOfWeek && IsActive;
        }

        public DateTime GetStartDateTime(DateTime date)
        {
            return date.Date.Add(StartTime);
        }

        public DateTime GetEndDateTime(DateTime date)
        {
            return date.Date.Add(EndTime);
        }

        #endregion
    }
}
