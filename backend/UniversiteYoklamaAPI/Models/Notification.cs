using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public enum NotificationCategory
    {
        Attendance = 1,
        Excuse = 2,
        Exam = 3,
        Schedule = 4,
        Course = 5,
        Risk = 6,
        Device = 7,
        System = 8,
    }

    public class Notification
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        [StringLength(50)]
        public required string Type { get; set; }

        public NotificationCategory Category { get; set; } = NotificationCategory.System;

        [Required]
        [StringLength(200)]
        public required string Title { get; set; }

        [Required]
        [StringLength(1000)]
        public required string Message { get; set; }

        [StringLength(200)]
        public string? MessageKey { get; set; }

        public string? MessageParamsJson { get; set; }

        public bool IsRead { get; set; } = false;

        public DateTime? ReadAt { get; set; }

        public bool IsDeleted { get; set; } = false;

        [Required]
        public DateTime CreatedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [StringLength(500)]
        public string? ActionUrl { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
