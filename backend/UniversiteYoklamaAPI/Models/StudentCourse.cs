using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class StudentCourse
    {
        [Key]
        public int Id { get; set; }
        
        public int StudentId { get; set; }
        
        public int CourseId { get; set; }
        
        public DateTime EnrollmentDate { get; set; } = DateTime.Now;
        
        public bool IsActive { get; set; } = true;

        // Navigation Properties
        public virtual required User Student { get; set; }
        public virtual required Course Course { get; set; }
    }
}