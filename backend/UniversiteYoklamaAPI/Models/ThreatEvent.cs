using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class ThreatEvent
    {
        [Key]
        public int Id { get; set; }

        public int? UserId { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [StringLength(256)]
        public string? DeviceFingerprintHash { get; set; }

        [Required, StringLength(64)]
        public required string ThreatType { get; set; }

        [Required, StringLength(16)]
        public required string Severity { get; set; }

        [StringLength(45)]
        public string? IpAddress { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(16)]
        public string? Platform { get; set; }

        public DateTime CreatedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
    }
}
