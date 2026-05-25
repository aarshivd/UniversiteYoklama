using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class BackupCode
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [Required]
        [StringLength(255)]
        public string CodeHash { get; set; } = string.Empty;

        [StringLength(8)]
        public string? CodePrefix { get; set; }

        public DateTime CreatedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public DateTime? UsedAt { get; set; }

        [StringLength(45)]
        public string? UsedFromIp { get; set; }
    }
}
