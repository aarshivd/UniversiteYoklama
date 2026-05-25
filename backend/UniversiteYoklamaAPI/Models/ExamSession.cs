using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class ExamSession
    {
        public int Id { get; set; }

        [Required]
        public int CourseId { get; set; }

        [Required]
        public int ClassroomId { get; set; }

        [Required]
        public int SemesterId { get; set; }

        public int? TeacherId { get; set; }

        [Required]
        [StringLength(20)]
        public string ExamType { get; set; } = string.Empty;

        [Required]
        public DateTime StartDateTime { get; set; }

        [Required]
        public DateTime EndDateTime { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public int CreatedBy { get; set; }


        public virtual Course? Course { get; set; }
        public virtual Classroom? Classroom { get; set; }
        public virtual Semester? Semester { get; set; }
        public virtual User? Teacher { get; set; }
        public virtual User? Creator { get; set; }


        public int DurationMinutes => (int)(EndDateTime - StartDateTime).TotalMinutes;

        public string ExamTypeName => ExamType switch
        {
            "Midterm" => "Vize",
            "Final" => "Final",
            "Makeup" => "BÃ¼tÃ¼nleme",
            _ => ExamType
        };
    }
}
