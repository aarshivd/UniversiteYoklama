using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class SingleSession
    {
        [Key]
        public int Id { get; set; }
        
        public int CourseId { get; set; }
        
        // YENİ: Her tek oturum için ayrı sınıf
        public int ClassroomId { get; set; }
        
        [Required]
        [StringLength(20)]
        public required string SessionType { get; set; } // "Theoretical" or "Practical"
        
        public DateTime StartDateTime { get; set; }
        
        public DateTime EndDateTime { get; set; }
        
        public string? Notes { get; set; }
        
        public bool IsOneTime { get; set; } = true;
        
        public bool IsActive { get; set; } = true;
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        
        public int CreatedBy { get; set; }

        // Navigation Properties
        public virtual required Course Course { get; set; }
        public virtual required Classroom Classroom { get; set; } // YENİ
        public virtual required User Creator { get; set; }
    }
}