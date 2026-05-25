using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class PushDevice
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [Required]
        [StringLength(2048)]
        public string Token { get; set; } = string.Empty;

        [Required]
        [StringLength(16)]
        public string Provider { get; set; } = "fcm";

        [Required]
        [StringLength(16)]
        public string Platform { get; set; } = "android";

        [StringLength(200)]
        public string? DeviceName { get; set; }

        [StringLength(8)]
        public string? Locale { get; set; }

        public DateTime RegisteredAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
        public DateTime LastSeenAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public bool IsActive { get; set; } = true;
    }
}
