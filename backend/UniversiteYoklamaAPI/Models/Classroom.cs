using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class Classroom
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string Name { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string BuildingName { get; set; }
        
        [Required]
        [Column(TypeName = "decimal(11,9)")]
        public decimal Latitude { get; set; }
        
        [Required]
        [Column(TypeName = "decimal(12,9)")]
        public decimal Longitude { get; set; }
        
        [Range(10, 1000, ErrorMessage = "Tolerans 10-1000 metre arasında olmalıdır.")]
        public int Tolerance { get; set; } = 50; // metre
        
        public bool IsActive { get; set; } = true;

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        public int CreatedBy { get; set; }

        public int DepartmentId { get; set; }

        // Navigation Properties
        public virtual required User Creator { get; set; }
        public virtual required Department Department { get; set; }
        public virtual ICollection<Course> Courses { get; set; } = new List<Course>();
    }
}