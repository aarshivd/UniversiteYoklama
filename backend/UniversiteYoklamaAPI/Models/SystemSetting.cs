using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class SystemSetting
    {
        [Key]
        public int Id { get; set; }
        
        [Required]
        [StringLength(100)]
        public required string SettingKey { get; set; }
        
        [Required]
        [StringLength(500)]
        public required string SettingValue { get; set; }
        
        [StringLength(255)]
        public string? Description { get; set; }

        public DateTime UpdatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public int? UpdatedBy { get; set; }

        public virtual User? Updater { get; set; }
    }
}
