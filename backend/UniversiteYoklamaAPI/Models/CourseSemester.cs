namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Ders-Dönem ilişkisi (Many-to-Many Junction Table)
    /// Bir ders birden fazla dönemde açılabilir
    /// </summary>
    public class CourseSemester
    {
        public int Id { get; set; }

        /// <summary>
        /// Ders ID
        /// </summary>
        public int CourseId { get; set; }

        /// <summary>
        /// Ders navigasyonu
        /// </summary>
        public Course Course { get; set; } = null!;

        /// <summary>
        /// Dönem ID
        /// </summary>
        public int SemesterId { get; set; }

        /// <summary>
        /// Dönem navigasyonu
        /// </summary>
        public Semester Semester { get; set; } = null!;

        /// <summary>
        /// Bu dönemde ders aktif mi?
        /// </summary>
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Döneme atama tarihi
        /// </summary>
        public DateTime AssignedDate { get; set; } = DateTime.UtcNow;
    }
}
