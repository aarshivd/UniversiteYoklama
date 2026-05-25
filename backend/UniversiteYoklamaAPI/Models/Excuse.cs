using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    public class Excuse
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public virtual User? Student { get; set; }

        [Required]
        public int AttendanceRecordId { get; set; }

        [ForeignKey("AttendanceRecordId")]
        public virtual AttendanceRecord? AttendanceRecord { get; set; }

        [Required]
        [StringLength(2000, MinimumLength = 10, ErrorMessage = "AÃ§Ä±klama en az 10, en fazla 2000 karakter olmalÄ±dÄ±r.")]
        public string Reason { get; set; } = string.Empty;

        public virtual ICollection<ExcuseFile> Files { get; set; } = new List<ExcuseFile>();

        [Required]
        public ExcuseStatus Status { get; set; } = ExcuseStatus.Pending;

        [StringLength(2000)]
        public string? AdminResponse { get; set; }

        [Required]
        public DateTime SubmittedAt { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public int? ReviewedBy { get; set; }

        [ForeignKey("ReviewedBy")]
        public virtual User? Reviewer { get; set; }

        public DateTime? ReviewedAt { get; set; }

        [StringLength(200)]
        public string? AttendanceFailureReason { get; set; }
    }

    public enum ExcuseStatus
    {
        Pending = 0,
        
        Approved = 1,
        
        Rejected = 2
    }
}
