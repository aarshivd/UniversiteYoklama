using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class AuditLogArchive
    {
        [Key]
        public int Id { get; set; }
        public int? UserId { get; set; }

        [Required]
        [StringLength(100)]
        public required string Action { get; set; }

        [Column(TypeName = "nvarchar(max)")]
        public string? Details { get; set; }

        [StringLength(45)]
        public string? IpAddress { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(255)]
        public string? Endpoint { get; set; }

        [StringLength(10)]
        public string? HttpMethod { get; set; }

        public bool IsSuccess { get; set; }

        [StringLength(2000)]
        public string? ErrorMessage { get; set; }

        [Required]
        public DateTime CreatedAt { get; set; }

        [StringLength(50)]
        public string? EntityType { get; set; }

        public int? EntityId { get; set; }

        [StringLength(256)]
        public string? DeviceHash { get; set; }

        [Column(TypeName = "nvarchar(max)")]
        public string? Metadata { get; set; }

        public bool IsAnonymized { get; set; } = false;

        public DateTime ArchivedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
    }
}
