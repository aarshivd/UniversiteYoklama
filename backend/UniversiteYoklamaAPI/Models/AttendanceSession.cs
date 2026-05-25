using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class AttendanceSession
    {
        [Key]
        public int Id { get; set; }
        
        public int CourseId { get; set; }

        public int ClassroomId { get; set; }
        
        public int TeacherId { get; set; }
        
        [Required]
        [StringLength(500)]
        public required string SessionCode { get; set; }
        
        [StringLength(1000)]
        public string? QrCodeData { get; set; }
        
        public DateTime StartTime { get; set; }
        
        public DateTime EndTime { get; set; }
        
        public int CodeValidityDuration { get; set; }
        
        [Required]
        [StringLength(20)]
        public required string SessionType { get; set; }
        
        public bool IsActive { get; set; } = true;

        public bool IsFinalized { get; set; } = false;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        [Required]
        public int SemesterId { get; set; }

        public bool AutoRefreshEnabled { get; set; } = false;

        public DateTime? LastQrRefreshAt { get; set; }

        public int? ExamSessionId { get; set; }

        [StringLength(20)]
        public string? ExamType { get; set; }

        public Guid? BlockGroupId { get; set; }

        public int? BlockOwnerSessionId { get; set; }

        public byte? BlockSize { get; set; }

        public virtual Course? Course { get; set; }
        public virtual Classroom? Classroom { get; set; }
        public virtual User? Teacher { get; set; }
        public virtual Semester? Semester { get; set; }
        public virtual ExamSession? ExamSession { get; set; }
        public virtual ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
    }
}
