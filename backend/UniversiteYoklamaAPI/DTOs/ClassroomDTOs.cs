using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateClassroomDto
    {
        [Required(ErrorMessage = "Sinif adi gereklidir.")]
        [StringLength(100, ErrorMessage = "Sinif adi en fazla 100 karakter olabilir.")]
        public required string Name { get; set; }

        [Required(ErrorMessage = "Bina adi gereklidir.")]
        [StringLength(100, ErrorMessage = "Bina adi en fazla 100 karakter olabilir.")]
        public required string BuildingName { get; set; }

        [Required(ErrorMessage = "Enlem degeri gereklidir.")]
        [Range(-90, 90, ErrorMessage = "Enlem degeri -90 ile 90 arasinda olmalidir.")]
        public decimal Latitude { get; set; }

        [Required(ErrorMessage = "Boylam degeri gereklidir.")]
        [Range(-180, 180, ErrorMessage = "Boylam degeri -180 ile 180 arasinda olmalidir.")]
        public decimal Longitude { get; set; }

        [Required(ErrorMessage = "Tolerans degeri gereklidir.")]
        [Range(10, 1000, ErrorMessage = "Tolerans degeri 10 ile 1000 metre arasinda olmalidir.")]
        public int Tolerance { get; set; }
    }

    public class UpdateClassroomDto
    {
        [Required(ErrorMessage = "Sinif adi gereklidir.")]
        [StringLength(100, ErrorMessage = "Sinif adi en fazla 100 karakter olabilir.")]
        public required string Name { get; set; }

        [Required(ErrorMessage = "Bina adi gereklidir.")]
        [StringLength(100, ErrorMessage = "Bina adi en fazla 100 karakter olabilir.")]
        public required string BuildingName { get; set; }

        [Required(ErrorMessage = "Enlem degeri gereklidir.")]
        [Range(-90, 90, ErrorMessage = "Enlem degeri -90 ile 90 arasinda olmalidir.")]
        public decimal Latitude { get; set; }

        [Required(ErrorMessage = "Boylam degeri gereklidir.")]
        [Range(-180, 180, ErrorMessage = "Boylam degeri -180 ile 180 arasinda olmalidir.")]
        public decimal Longitude { get; set; }

        [Required(ErrorMessage = "Tolerans degeri gereklidir.")]
        [Range(10, 1000, ErrorMessage = "Tolerans degeri 10 ile 1000 metre arasinda olmalidir.")]
        public int Tolerance { get; set; }
    }

    public class ClassroomDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public required string BuildingName { get; set; }
        public decimal Latitude { get; set; }
        public decimal Longitude { get; set; }
        public int Tolerance { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedDate { get; set; }
        public required string CreatedBy { get; set; }
    }
}
