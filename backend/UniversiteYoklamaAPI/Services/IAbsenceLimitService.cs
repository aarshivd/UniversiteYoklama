using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Devamsızlık limiti hesaplama ve risk değerlendirme servisi
    /// </summary>
    public interface IAbsenceLimitService
    {
        /// <summary>
        /// Belirli bir öğrencinin bir dersteki devamsızlık durumunu hesaplar
        /// </summary>
        Task<StudentAbsenceLimitDto> GetStudentAbsenceLimitAsync(int studentId, int courseId);

        /// <summary>
        /// Bir öğrencinin tüm derslerindeki devamsızlık durumlarını hesaplar
        /// </summary>
        Task<List<StudentAbsenceLimitDto>> GetStudentAllAbsenceLimitsAsync(int studentId);

        /// <summary>
        /// Bir dersdeki tüm öğrencilerin devamsızlık durumlarını hesaplar
        /// </summary>
        Task<List<StudentAbsenceLimitDto>> GetCourseAbsenceLimitsAsync(int courseId);

        /// <summary>
        /// Risk altındaki öğrencileri bulur (limit aşımı veya limite yakın)
        /// </summary>
        Task<List<StudentAbsenceLimitDto>> GetAtRiskStudentsAsync(int? departmentId = null);
    }
}