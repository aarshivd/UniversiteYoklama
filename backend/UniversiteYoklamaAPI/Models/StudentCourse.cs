using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class StudentCourse
    {
        [Key]
        public int Id { get; set; }
        
        public int StudentId { get; set; }
        
        public int CourseId { get; set; }

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime EnrollmentDate { get; set; } = DateTime.UtcNow;

        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Bu kaydın ait olduğu dönem (opsiyonel, geriye dönük uyumluluk için)
        /// </summary>
        public int? SemesterId { get; set; }

        // Navigation Properties
        public virtual required User Student { get; set; }
        public virtual required Course Course { get; set; }
        public virtual Semester? Semester { get; set; }
    }
}