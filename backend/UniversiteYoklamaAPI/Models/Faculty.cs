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

        // ✅ FIX: Use DateTime.UtcNow for timezone safety
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Fakülte Dekanı (SuperAdmin) kullanıcı ID'si
        /// </summary>
        public int? DeanId { get; set; }

        // Navigation Properties
        
        /// <summary>
        /// Fakülte Dekanı (SuperAdmin)
        /// </summary>
        public virtual User? Dean { get; set; }
        
        public virtual ICollection<Department> Departments { get; set; } = new List<Department>();
        
        /// <summary>
        /// Fakültedeki tüm kullanıcılar
        /// </summary>
        public virtual ICollection<User> Users { get; set; } = new List<User>();
    }
}