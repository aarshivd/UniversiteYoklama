using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/exams")]
    [Authorize(Policy = "AdminOrAbove")]
    public class ExamSessionController : ControllerBase
    {
        private readonly IExamSessionService _examService;
        private readonly ILogger<ExamSessionController> _logger;

        public ExamSessionController(
            IExamSessionService examService,
            ILogger<ExamSessionController> logger)
        {
            _examService = examService;
            _logger = logger;
        }

        #region Helper Methods

        private int GetUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        private int? GetDepartmentId()
        {
            var claim = User.FindFirstValue("DepartmentId");
            if (string.IsNullOrEmpty(claim) || !int.TryParse(claim, out int departmentId))
            {
                return null;
            }
            return departmentId;
        }

        #endregion

        #region CRUD Endpoints

        /// <summary>
        /// Dönem ve türe göre sınav oturumlarını listeler
        /// </summary>
        [HttpGet]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<List<ExamSessionDto>>>> GetExams(
            [FromQuery] int semesterId,
            [FromQuery] string? examType)
        {
            try
            {
                var data = await _examService.GetExamSessionsAsync(semesterId, examType, GetDepartmentId());
                return Ok(ApiResponseDto<List<ExamSessionDto>>.SuccessResult(data, "Sınav oturumları başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sınav oturumları listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<ExamSessionDto>>.ErrorResult(
                    "Sınav oturumları yüklenirken hata oluştu."));
            }
        }

        /// <summary>
        /// Tek bir sınav oturumunu getirir
        /// </summary>
        [HttpGet("{id}")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<ExamSessionDto>>> GetExamById(int id)
        {
            try
            {
                var data = await _examService.GetExamSessionByIdAsync(id);
                if (data == null)
                {
                    return NotFound(ApiResponseDto<ExamSessionDto>.ErrorResult("Sınav oturumu bulunamadı."));
                }
                return Ok(ApiResponseDto<ExamSessionDto>.SuccessResult(data, "Sınav oturumu başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sınav oturumu getirilirken hata oluştu. Id: {ExamId}", id);
                return StatusCode(500, ApiResponseDto<ExamSessionDto>.ErrorResult(
                    "Sınav oturumu yüklenirken hata oluştu."));
            }
        }

        /// <summary>
        /// Yeni sınav oturumu oluşturur
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<ApiResponseDto<ExamSessionDto>>> CreateExam([FromBody] CreateExamSessionDto dto)
        {
            try
            {
                var data = await _examService.CreateExamSessionAsync(dto, GetUserId());
                return Ok(ApiResponseDto<ExamSessionDto>.SuccessResult(data, "Sınav oturumu başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sınav oturumu oluşturulurken hata oluştu");
                return StatusCode(500, ApiResponseDto<ExamSessionDto>.ErrorResult(ex.Message));
            }
        }

        /// <summary>
        /// Mevcut sınav oturumunu günceller
        /// </summary>
        [HttpPut("{id}")]
        public async Task<ActionResult<ApiResponseDto<ExamSessionDto>>> UpdateExam(int id, [FromBody] UpdateExamSessionDto dto)
        {
            try
            {
                var data = await _examService.UpdateExamSessionAsync(id, dto);
                return Ok(ApiResponseDto<ExamSessionDto>.SuccessResult(data, "Sınav oturumu başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sınav oturumu güncellenirken hata oluştu. Id: {ExamId}", id);
                return StatusCode(500, ApiResponseDto<ExamSessionDto>.ErrorResult(ex.Message));
            }
        }

        /// <summary>
        /// Sınav oturumunu siler (soft delete)
        /// </summary>
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteExam(int id)
        {
            try
            {
                await _examService.DeleteExamSessionAsync(id);
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Sınav oturumu başarıyla silindi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sınav oturumu silinirken hata oluştu. Id: {ExamId}", id);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
        }

        #endregion

        #region Conflict Check

        /// <summary>
        /// Öğretmen ve derslik çakışma kontrolü
        /// </summary>
        [HttpGet("check-conflict")]
        public async Task<ActionResult<ApiResponseDto<ConflictCheckResult>>> CheckConflict(
            [FromQuery] int? teacherId,
            [FromQuery] int classroomId,
            [FromQuery] DateTime startDateTime,
            [FromQuery] DateTime endDateTime,
            [FromQuery] int? excludeId)
        {
            try
            {
                var result = await _examService.CheckExamConflictAsync(
                    teacherId, classroomId, startDateTime, endDateTime, excludeId);

                return Ok(ApiResponseDto<ConflictCheckResult>.SuccessResult(
                    result, result.HasConflict ? "Çakışma bulundu." : "Çakışma yok."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sınav çakışma kontrolü yapılırken hata oluştu");
                return StatusCode(500, ApiResponseDto<ConflictCheckResult>.ErrorResult(
                    "Çakışma kontrolü yapılırken hata oluştu."));
            }
        }

        #endregion

        #region Batch Operations

        /// <summary>
        /// Toplu sınav taslağı doğrulama (çakışma kontrolü)
        /// </summary>
        [HttpPost("validate-batch")]
        public async Task<ActionResult<ApiResponseDto<ExamBatchValidationResultDto>>> ValidateBatch(
            [FromBody] ExamBatchValidationRequestDto request)
        {
            try
            {
                var result = await _examService.ValidateExamBatchAsync(request, GetDepartmentId());

                var message = result.IsValid
                    ? "Doğrulama başarılı, çakışma bulunamadı."
                    : $"{result.ConflictCount} çakışma bulundu.";

                return Ok(ApiResponseDto<ExamBatchValidationResultDto>.SuccessResult(result, message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Toplu sınav doğrulama sırasında hata oluştu");
                return StatusCode(500, ApiResponseDto<ExamBatchValidationResultDto>.ErrorResult(
                    "Doğrulama yapılırken hata oluştu."));
            }
        }

        /// <summary>
        /// Doğrulanmış sınav taslaklarını veritabanına uygular
        /// </summary>
        [HttpPost("apply-batch")]
        public async Task<ActionResult<ApiResponseDto<ExamBatchApplyResultDto>>> ApplyBatch(
            [FromBody] ExamBatchValidationRequestDto request)
        {
            try
            {
                var result = await _examService.ApplyExamBatchAsync(request, GetUserId(), GetDepartmentId());

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<ExamBatchApplyResultDto>.ErrorResult(
                        result.ErrorMessage ?? "Sınav programı uygulanırken hata oluştu."));
                }

                return Ok(ApiResponseDto<ExamBatchApplyResultDto>.SuccessResult(
                    result,
                    $"{result.ExamsCreated} sınav oluşturuldu, {result.ExamsUpdated} sınav güncellendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Toplu sınav uygulama sırasında hata oluştu");
                return StatusCode(500, ApiResponseDto<ExamBatchApplyResultDto>.ErrorResult(
                    "Sınav programı uygulanırken hata oluştu."));
            }
        }

        #endregion

        #region Semester Exam Statuses

        /// <summary>
        /// Dönemdeki derslerin sınav durumlarını getirir (vize/final/bütünleme planlanmış mı)
        /// </summary>
        [HttpGet("semester/{semesterId}/courses")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<List<CourseExamStatusDto>>>> GetCourseExamStatuses(int semesterId)
        {
            try
            {
                var data = await _examService.GetCourseExamStatusesAsync(semesterId, GetDepartmentId());
                return Ok(ApiResponseDto<List<CourseExamStatusDto>>.SuccessResult(
                    data, "Ders sınav durumları başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ders sınav durumları getirilirken hata oluştu. SemesterId: {SemesterId}", semesterId);
                return StatusCode(500, ApiResponseDto<List<CourseExamStatusDto>>.ErrorResult(
                    "Ders sınav durumları yüklenirken hata oluştu."));
            }
        }

        #endregion

        #region Auto Create

        /// <summary>
        /// Dönemdeki tüm dersler için otomatik sınav oturumu placeholder'ları oluşturur
        /// </summary>
        [HttpPost("auto-create/{semesterId}")]
        public async Task<ActionResult<ApiResponseDto<bool>>> AutoCreateExams(int semesterId)
        {
            try
            {
                await _examService.AutoCreateExamsForSemesterAsync(semesterId, GetUserId());
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Sınav oturumları otomatik olarak oluşturuldu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Otomatik sınav oluşturma sırasında hata oluştu. SemesterId: {SemesterId}", semesterId);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
        }

        #endregion
    }
}
