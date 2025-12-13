using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class Faculty
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string Name { get; set; }
        
        [StringLength(20)]
        public string? Code { get; set; }
        
        public bool IsActive { get; set; } = true;
        
        public DateTime CreatedDate { get; set; } = DateTime.Now;

        // Navigation Properties
        public virtual ICollection<Department> Departments { get; set; } = new List<Department>();
    }
}