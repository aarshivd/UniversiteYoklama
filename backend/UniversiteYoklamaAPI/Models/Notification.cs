using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class Notification
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        /// <summary>
        /// "ExcuseApproved" | "ExcuseRejected" | "SessionStarted" | "DeviceRequestApproved" | "DeviceRequestRejected"
        /// </summary>
        [Required]
        [StringLength(50)]
        public required string Type { get; set; }

        [Required]
        [StringLength(200)]
        public required string Title { get; set; }

        [Required]
        [StringLength(1000)]
        public required string Message { get; set; }

        public bool IsRead { get; set; } = false;

        [Required]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Frontend URL for navigation (optional)
        /// </summary>
        [StringLength(500)]
        public string? ActionUrl { get; set; }

        // Navigation
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
