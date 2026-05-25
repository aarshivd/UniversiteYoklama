using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class DeviceChangeRequestFile
    {
        [Key]
        public int Id { get; set; }

        public int? DeviceChangeRequestId { get; set; }

        [ForeignKey("DeviceChangeRequestId")]
        public virtual DeviceChangeRequest? DeviceChangeRequest { get; set; }

        [Required]
        public byte[] FileContent { get; set; } = Array.Empty<byte>();

        [Required]
        [StringLength(100)]
        public string ContentType { get; set; } = string.Empty;

        [Required]
        [StringLength(255)]
        public string OriginalFileName { get; set; } = string.Empty;

        public long FileSize { get; set; }

        public DateTime UploadedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public int? UploadedByUserId { get; set; }

        [ForeignKey("UploadedByUserId")]
        public virtual User? UploadedBy { get; set; }
    }
}
