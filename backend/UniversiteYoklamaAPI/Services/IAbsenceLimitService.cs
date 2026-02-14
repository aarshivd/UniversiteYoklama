using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Devamsızlık limiti hesaplama ve risk değerlendirme servisi
    /// Dönem bazlı filtreleme destekler
    /// </summary>
    public interface IAbsenceLimitService
    {
        /// <summary>
        /// Belirli bir öğrencinin bir dersteki devamsızlık durumunu hesaplar
        /// </summary>
        /// <param name="studentId">Öğrenci ID</param>
        /// <param name="courseId">Ders ID</param>
        /// <param name="semesterId">Dönem ID (null ise aktif dönem kullanılır)</param>
        Task<StudentAbsenceLimitDto> GetStudentAbsenceLimitAsync(
            int studentId, int courseId, int? semesterId = null);

        /// <summary>
        /// Bir öğrencinin tüm derslerindeki devamsızlık durumlarını hesaplar
        /// </summary>
        /// <param name="studentId">Öğrenci ID</param>
        /// <param name="semesterId">Dönem ID (null ise aktif dönem kullanılır)</param>
        Task<List<StudentAbsenceLimitDto>> GetStudentAllAbsenceLimitsAsync(
            int studentId, int? semesterId = null);

        /// <summary>
        /// Bir dersdeki tüm öğrencilerin devamsızlık durumlarını hesaplar
        /// </summary>
        /// <param name="courseId">Ders ID</param>
        /// <param name="semesterId">Dönem ID (null ise aktif dönem kullanılır)</param>
        Task<List<StudentAbsenceLimitDto>> GetCourseAbsenceLimitsAsync(
            int courseId, int? semesterId = null);

        /// <summary>
        /// Risk altındaki öğrencileri bulur (limit aşımı veya limite yakın)
        /// </summary>
        /// <param name="departmentId">Bölüm ID (isteğe bağlı)</param>
        /// <param name="semesterId">Dönem ID (null ise aktif dönem kullanılır)</param>
        Task<List<StudentAbsenceLimitDto>> GetAtRiskStudentsAsync(
            int? departmentId = null, int? semesterId = null);
    }
}
