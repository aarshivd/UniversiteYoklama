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

        public AcademicUnitType Type { get; set; } = AcademicUnitType.Fakulte;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public int? DeanId { get; set; }

        
        public virtual User? Dean { get; set; }
        
        public virtual ICollection<Department> Departments { get; set; } = new List<Department>();
        
        public virtual ICollection<User> Users { get; set; } = new List<User>();
    }
}
