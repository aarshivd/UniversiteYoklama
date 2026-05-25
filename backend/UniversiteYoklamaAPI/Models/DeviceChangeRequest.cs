using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public enum DeviceChangeStatus
    {
        Pending,
        Approved,
        Rejected,
        Cancelled,
        Expired
    }

    public class DeviceChangeRequest
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [StringLength(256)]
        public string? OldDeviceHash { get; set; }

        [StringLength(256)]
        public string? NewDeviceHash { get; set; }

        [StringLength(200)]
        public string? NewDeviceName { get; set; }

        [StringLength(1000)]
        public string? Reason { get; set; }

        [Required]
        public DateTime RequestedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public DeviceChangeStatus Status { get; set; } = DeviceChangeStatus.Pending;

        public DateTime? ProcessedAt { get; set; }

        public int? ProcessedBy { get; set; }

        [StringLength(1000)]
        public string? AdminNotes { get; set; }

        [StringLength(45)]
        public string? RequestedFromIp { get; set; }

        [StringLength(500)]
        public string? RequestedUserAgent { get; set; }

        [StringLength(128)]
        public string? ApprovalToken { get; set; }

        public DateTime? ApprovalTokenExpiry { get; set; }

        public bool ApprovalTokenUsed { get; set; } = false;

        [StringLength(500)]
        public string? DocumentPath { get; set; }

        public DevicePlatform? OldDevicePlatform { get; set; }

        public DevicePlatform? NewDevicePlatform { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [ForeignKey("ProcessedBy")]
        public virtual User? Processor { get; set; }

        public virtual ICollection<DeviceChangeRequestFile> Files { get; set; } = new List<DeviceChangeRequestFile>();

        [Timestamp]
        public byte[]? RowVersion { get; set; }
    }
}
