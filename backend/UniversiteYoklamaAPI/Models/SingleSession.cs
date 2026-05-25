using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class SingleSession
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
        public DateTime StartDateTime { get; set; }
        
        [Required]
        public DateTime EndDateTime { get; set; }
        
        [StringLength(500)]
        public string? Notes { get; set; }
        
        public bool IsOneTime { get; set; } = true;
        
        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
        
        public int CreatedBy { get; set; }

        public int? TeacherId { get; set; }

        [ForeignKey("CourseId")]
        public virtual Course? Course { get; set; }

        [ForeignKey("ClassroomId")]
        public virtual Classroom? Classroom { get; set; }

        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }

        [ForeignKey("TeacherId")]
        public virtual User? Teacher { get; set; }

        #region Computed Properties

        [NotMapped]
        public int DurationMinutes => (int)(EndDateTime - StartDateTime).TotalMinutes;

        [NotMapped]
        public int DayOfWeek => (int)StartDateTime.DayOfWeek;

        [NotMapped]
        public string DayName => GetDayName();

        #endregion

        #region Helper Methods

        public string GetDayName()
        {
            return Helpers.ScheduleHelper.GetDayOfWeekName(DayOfWeek);
        }

        public bool IsPast => EndDateTime < UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public bool IsCurrentlyActive => StartDateTime <= UniversiteYoklamaAPI.Helpers.TimeHelper.Now && EndDateTime >= UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        #endregion
    }
}
