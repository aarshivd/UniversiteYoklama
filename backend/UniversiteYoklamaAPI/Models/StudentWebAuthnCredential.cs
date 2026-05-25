using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class StudentWebAuthnCredential
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        public required byte[] CredentialId { get; set; }

        [Required]
        public required byte[] PublicKey { get; set; }

        [Required]
        public uint SignCount { get; set; }

        [Required]
        [StringLength(32)]
        public string CredentialType { get; set; } = "public-key";

        [StringLength(256)]
        public string? Transports { get; set; }

        [Required]
        public Guid AaGuid { get; set; }

        [StringLength(200)]
        public string? DeviceName { get; set; }

        [Required]
        public bool BackupEligible { get; set; } = false;

        [Required]
        public bool BackupState { get; set; } = false;

        [Required]
        public bool IsActive { get; set; } = true;

        [Required]
        public DateTime RegisteredAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public DateTime LastUsedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [StringLength(45)]
        public string? RegisteredFromIp { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(128)]
        public string? DPoPKeyThumbprint { get; set; }

        [Required]
        public DevicePlatform Platform { get; set; } = DevicePlatform.Web;

        [StringLength(100)]
        public string? DeviceModel { get; set; }

        [StringLength(50)]
        public string? OsVersion { get; set; }

        [StringLength(50)]
        public string? Brand { get; set; }

        public bool? IsHardwareBacked { get; set; }

        [StringLength(32)]
        public string? SecurityLevel { get; set; }

        [StringLength(32)]
        public string? AttestationFormat { get; set; }

        public bool IsPrimary { get; set; } = true;

        [Timestamp]
        public byte[]? RowVersion { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
