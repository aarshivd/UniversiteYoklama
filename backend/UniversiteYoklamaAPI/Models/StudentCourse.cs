using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    public class StudentCourse
    {
        [Key]
        public int Id { get; set; }
        
        public int StudentId { get; set; }
        
        public int CourseId { get; set; }

        public DateTime EnrollmentDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public bool IsActive { get; set; } = true;

        [Required]
        public int SemesterId { get; set; }

        public bool IsFailedByAbsence { get; set; } = false;
        public DateTime? FailedByAbsenceAt { get; set; }
        public int? FailedTheoreticalAbsences { get; set; }
        public int? FailedPracticalAbsences { get; set; }

        public virtual required User Student { get; set; }
        public virtual required Course Course { get; set; }
        public virtual Semester? Semester { get; set; }
    }
}
