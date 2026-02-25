using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface ISchedulePlannerService
    {
        /// <summary>
        /// Bir dönemin tüm ders ve oturum şablonlarını export eder
        /// Admin'in eski dönemden ders programı şablonu çekmesi için kullanılır
        /// </summary>
        Task<SemesterCourseTemplatesDto> GetSemesterCourseTemplatesAsync(int semesterId, int? departmentId);

        /// <summary>
        /// Taslak derslerin toplu çakışma kontrolü
        /// Hem taslak dersler arasında hem de mevcut DB kayıtları ile çakışma kontrol eder
        /// </summary>
        Task<BatchValidationResultDto> ValidateBatchAsync(BatchValidationRequestDto request, int? departmentId);

        /// <summary>
        /// Doğrulanmış taslak dersleri veritabanına kaydeder
        /// Önce doğrulama yapar, sonra transaction içinde tüm kayıtları oluşturur
        /// </summary>
        Task<BatchApplyResultDto> ApplyBatchAsync(BatchValidationRequestDto request, int userId, int? departmentId);
    }
}
