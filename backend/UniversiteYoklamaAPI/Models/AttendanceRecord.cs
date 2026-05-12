using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public enum AttendanceStatus
    {
        PresentOnTime = 0,

        PresentLate = 1,

        PresentTooLate = 2,

        PresentInvalidLocation = 3,

        Absent = 4,

        Excused = 5,

        Pending = 6
    }

    public enum AttendanceMarkSource
    {
        Qr = 0,

        Manual = 1,

        Excuse = 2,

        AdminOverride = 3
    }

    public class AttendanceRecord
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
        public DateTime Timestamp { get; set; }

        [Required]
        public bool IsPresent { get; set; }

        public decimal? LocationLatitude { get; set; }

        public decimal? LocationLongitude { get; set; }

        public decimal? DistanceFromClassroom { get; set; }

        public bool IsLocationValid { get; set; }

        public bool IsLocationMocked { get; set; } = false;

        public double? LocationAccuracy { get; set; }

        public bool IsExcused { get; set; } = false;

        [Required]
        public AttendanceStatus Status { get; set; } = AttendanceStatus.Absent;

        public virtual Excuse? Excuse { get; set; }

        [Required]
        public AttendanceMarkSource MarkSource { get; set; } = AttendanceMarkSource.Qr;

        public int? MarkedByUserId { get; set; }

        [ForeignKey("MarkedByUserId")]
        public virtual User? MarkedBy { get; set; }

        [StringLength(45)]
        public string? IpAddress { get; set; }

        [StringLength(500)]
        public string? UserAgent { get; set; }

        [StringLength(256)]
        public string? DeviceHash { get; set; }

        [Timestamp]
        public byte[] RowVersion { get; set; } = Array.Empty<byte>();
    }
}
