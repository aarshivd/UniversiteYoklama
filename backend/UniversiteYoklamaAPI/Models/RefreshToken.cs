using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class RefreshToken
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [StringLength(64)]
        public required string TokenHash { get; set; }

        [Required]
        public Guid FamilyId { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        [StringLength(128)]
        public required string DPoPThumbprint { get; set; }

        public DateTime ExpiresAt { get; set; }

        public DateTime CreatedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public DateTime? UsedAt { get; set; }

        public DateTime? RevokedAt { get; set; }

        public int? ReplacedByTokenId { get; set; }

        public bool ReuseDetected { get; set; }

        [StringLength(45)]
        public string? CreatedFromIp { get; set; }

        [StringLength(50)]
        public string? RevokedReason { get; set; }

        public virtual User? User { get; set; }
    }
}
