using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Sınav oturumu (Vize, Final, Bütünleme)
    /// </summary>
    public class ExamSession
    {
        public int Id { get; set; }

        /// <summary>Sınavı yapılacak ders</summary>
        [Required]
        public int CourseId { get; set; }

        /// <summary>Sınav dersliği</summary>
        [Required]
        public int ClassroomId { get; set; }

        /// <summary>Ait olduğu dönem</summary>
        [Required]
        public int SemesterId { get; set; }

        /// <summary>Gözetmen (null ise dersin öğretmeni)</summary>
        public int? TeacherId { get; set; }

        /// <summary>Sınav türü: "Midterm", "Final", "Makeup"</summary>
        [Required]
        [StringLength(20)]
        public string ExamType { get; set; } = string.Empty;

        /// <summary>Sınav başlangıç tarihi ve saati</summary>
        [Required]
        public DateTime StartDateTime { get; set; }

        /// <summary>Sınav bitiş tarihi ve saati</summary>
        [Required]
        public DateTime EndDateTime { get; set; }

        /// <summary>Açıklama</summary>
        [StringLength(500)]
        public string? Notes { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        public int CreatedBy { get; set; }

        // ─────────────────────────────────────────────────────────────────────
        // Navigation Properties
        // ─────────────────────────────────────────────────────────────────────

        public virtual Course? Course { get; set; }
        public virtual Classroom? Classroom { get; set; }
        public virtual Semester? Semester { get; set; }
        public virtual User? Teacher { get; set; }
        public virtual User? Creator { get; set; }

        // ─────────────────────────────────────────────────────────────────────
        // Computed Properties
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>Sınav süresi (dakika)</summary>
        public int DurationMinutes => (int)(EndDateTime - StartDateTime).TotalMinutes;

        /// <summary>Türkçe sınav türü adı</summary>
        public string ExamTypeName => ExamType switch
        {
            "Midterm" => "Vize",
            "Final" => "Final",
            "Makeup" => "Bütünleme",
            _ => ExamType
        };
    }
}
