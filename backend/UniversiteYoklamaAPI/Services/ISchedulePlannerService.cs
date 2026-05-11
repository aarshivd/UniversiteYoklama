using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface ISchedulePlannerService
    {
        Task<SemesterCourseTemplatesDto> GetSemesterCourseTemplatesAsync(int semesterId, int? departmentId);

        Task<BatchValidationResultDto> ValidateBatchAsync(BatchValidationRequestDto request, int? departmentId);

        Task<BatchApplyResultDto> ApplyBatchAsync(BatchValidationRequestDto request, int userId, int? departmentId);
    }
}
