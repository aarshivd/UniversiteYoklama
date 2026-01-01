using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class Department
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string Name { get; set; }
        
        [StringLength(20)]
        public string? Code { get; set; }
        
        [Required]
        public int FacultyId { get; set; }
        
        public bool IsActive { get; set; } = true;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        // Navigation Properties
        public virtual Faculty Faculty { get; set; } = null!;
        public virtual ICollection<Course> Courses { get; set; } = new List<Course>();
        public virtual ICollection<User> Users { get; set; } = new List<User>();
        public virtual ICollection<Classroom> Classrooms { get; set; } = new List<Classroom>();
    }
}