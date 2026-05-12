using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class AttendanceAttempt
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int SessionId { get; set; }

        [ForeignKey("SessionId")]
        public virtual AttendanceSession? Session { get; set; }

        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public virtual User? Student { get; set; }

        [Required]
        public DateTime AttemptTime { get; set; }

        public decimal? LocationLatitude { get; set; }
        public decimal? LocationLongitude { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool IsLocationValid { get; set; }
        public bool IsSuccessful { get; set; }
        
        [StringLength(500)]
        public string? FailureReason { get; set; }

        [StringLength(45)]
        public string? IpAddress { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(256)]
        public string? DeviceHash { get; set; }
    }
}
