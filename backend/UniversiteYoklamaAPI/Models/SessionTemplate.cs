using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class SessionTemplate
    {
        [Key]
        public int Id { get; set; }
        
        public int CourseId { get; set; }
           
        public int ClassroomId { get; set; }
        
        [Required]
        [StringLength(20)]
        public required string SessionType { get; set; } // "Theoretical" or "Practical"
        
        public int DayOfWeek { get; set; } // 0=Sunday, 1=Monday... 6=Saturday
        
        public TimeSpan StartTime { get; set; } // HH:mm format
        
        public TimeSpan EndTime { get; set; } // HH:mm format
        
        public bool IsActive { get; set; } = true;
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        
        public int CreatedBy { get; set; }

        // Navigation Properties
        public virtual required Course Course { get; set; }
        public virtual required Classroom Classroom { get; set; } // YENİ
        public virtual required User Creator { get; set; }
    }
}