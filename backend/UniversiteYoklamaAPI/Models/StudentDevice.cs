using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class StudentDevice
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        [StringLength(256)]
        public required string DeviceHash { get; set; }

        [StringLength(200)]
        public string? DeviceName { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(128)]
        public string? DPoPKeyThumbprint { get; set; }

        public bool IsHardwareBacked { get; set; } = false;

        [StringLength(32)]
        public string? SecurityLevel { get; set; }

        [StringLength(100)]
        public string? DeviceModel { get; set; }

        [StringLength(50)]
        public string? OsVersion { get; set; }

        [StringLength(50)]
        public string? Brand { get; set; }

        [Required]
        public DateTime RegisteredAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public DateTime LastUsedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public bool IsActive { get; set; } = true;

        [Required]
        public DevicePlatform Platform { get; set; } = DevicePlatform.Web;

        [StringLength(45)]
        public string? RegisteredFromIp { get; set; }

        public DateTime? DeactivatedAt { get; set; }

        public int? DeactivatedBy { get; set; }

        [StringLength(500)]
        public string? DeactivationReason { get; set; }

        [Timestamp]
        public byte[]? RowVersion { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [ForeignKey("DeactivatedBy")]
        public virtual User? Deactivator { get; set; }
    }
}
