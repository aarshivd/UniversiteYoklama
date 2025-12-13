using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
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
        public bool IsExcused { get; set; } = false; // Mazeret durumu
    }
}
