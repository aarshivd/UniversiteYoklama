using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;
using UniversiteYoklamaAPI.Services.Schedule;
using System.Security.Claims;

namespace UniversiteYoklamaAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SessionOverridesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<SessionOverridesController> _logger;
    private readonly IScheduleConflictService _conflictService;
    private readonly IAuditLogService _auditLogService;
    private readonly INotificationService _notificationService;

    public SessionOverridesController(
        ApplicationDbContext context,
        ILogger<SessionOverridesController> logger,
        IScheduleConflictService conflictService,
        IAuditLogService auditLogService,
        INotificationService notificationService)
    {
        _context = context;
        _logger = logger;
        _conflictService = conflictService;
        _auditLogService = auditLogService;
        _notificationService = notificationService;
    }

    private (int UserId, string Role, int? DeptId, int? FacId) GetCallerContext()
    {
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "";
        int.TryParse(userIdStr, out var userId);
        var role = User.FindFirst(ClaimTypes.Role)?.Value ?? "";

        var deptIdStr = User.FindFirst("DepartmentId")?.Value;
        int? deptId = int.TryParse(deptIdStr, out var d) ? d : null;

        var facIdStr = User.FindFirst("FacultyId")?.Value;
        int? facId = int.TryParse(facIdStr, out var f) ? f : null;

        return (userId, role, deptId, facId);
    }

    private async Task NotifyOverrideToStudentsAsync(
        int sessionTemplateId,
        string eventType,
        string titleKey,
        string messageKey,
        string overrideDate,
        string? courseCode,
        string? overrideClassroom)
    {
        try
        {
            var template = await _context.SessionTemplates
                .Where(t => t.Id == sessionTemplateId)
                .Select(t => new { t.CourseId, CourseCode = t.Course != null ? t.Course.CourseCode : null })
                .FirstOrDefaultAsync();

            if (template == null) return;

            var studentIds = await _context.StudentCourses
                .Where(sc => sc.CourseId == template.CourseId && sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToListAsync();

            if (studentIds.Count == 0) return;

            var codeStr = courseCode ?? template.CourseCode ?? "";
            var classroomStr = overrideClassroom ?? "";
            var title = codeStr;
            var message = $"{codeStr} dersi {overrideDate} iÃ§in deÄŸiÅŸti{(string.IsNullOrEmpty(classroomStr) ? "" : $" â†’ {classroomStr}")}";

            await _notificationService.CreateBulkAsync(
                studentIds,
                NotificationCategory.Schedule,
                eventType,
                title,
                message,
                messageKey,
                new { courseCode = codeStr, date = overrideDate, newClassroom = classroomStr },
                "/student/schedule");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "SessionOverride notification dispatch failed for template {TemplateId}", sessionTemplateId);
        }
    }


    [HttpGet]
    [Authorize(Roles = "Admin,Dean,Teacher,SuperAdmin,AlfaAdmin")]
    public async Task<ActionResult<ApiResponseDto<List<SessionOverrideListItemDto>>>> GetAll(
        [FromQuery] int? sessionTemplateId = null,
        [FromQuery] int? courseId = null,
        [FromQuery] string? startDate = null,
        [FromQuery] string? endDate = null,
        [FromQuery] bool? isActive = null)
    {
        try
        {
            var (userId, role, deptId, facId) = GetCallerContext();

            var query = _context.SessionTemplateOverrides
                .Include(so => so.SessionTemplate)
                    .ThenInclude(st => st.Course)
                        .ThenInclude(c => c.Department)
                .Include(so => so.OverrideClassroom)
                .AsQueryable();

            query = SessionOverrideScopePolicy.ApplyScope(query, role, userId, deptId, facId);

            if (sessionTemplateId.HasValue)
                query = query.Where(so => so.SessionTemplateId == sessionTemplateId.Value);

            if (courseId.HasValue)
                query = query.Where(so => so.SessionTemplate.CourseId == courseId.Value);

            if (!string.IsNullOrEmpty(startDate) && DateTime.TryParse(startDate, out var start))
                query = query.Where(so => so.OverrideDate >= start.Date);

            if (!string.IsNullOrEmpty(endDate) && DateTime.TryParse(endDate, out var end))
                query = query.Where(so => so.OverrideDate <= end.Date);

            if (isActive.HasValue)
                query = query.Where(so => so.IsActive == isActive.Value);

            var overrides = await query
                .OrderBy(so => so.OverrideDate)
                .Select(so => new SessionOverrideListItemDto
                {
                    Id = so.Id,
                    SessionTemplateId = so.SessionTemplateId,
                    OverrideDate = so.OverrideDate.ToString("yyyy-MM-dd"),
                    CourseCode = so.SessionTemplate.Course.CourseCode,
                    CourseName = so.SessionTemplate.Course.CourseName,
                    OverrideClassroomId = so.OverrideClassroomId,
                    OverrideClassroomName = so.OverrideClassroom != null ? so.OverrideClassroom.Name : null,
                    OverrideStartTime = so.OverrideStartTime != null ? so.OverrideStartTime.Value.ToString("hh\\:mm") : null,
                    OverrideEndTime = so.OverrideEndTime != null ? so.OverrideEndTime.Value.ToString("hh\\:mm") : null,
                    OverrideTimeRange = so.OverrideStartTime != null && so.OverrideEndTime != null
                        ? $"{so.OverrideStartTime:hh\\:mm} - {so.OverrideEndTime:hh\\:mm}"
                        : null,
                    OverrideTeacherId = so.OverrideTeacherId,
                    IsCancelled = so.IsCancelled,
                    Notes = so.Notes,
                    IsActive = so.IsActive
                })
                .ToListAsync();

            return Ok(new ApiResponseDto<List<SessionOverrideListItemDto>>
            {
                Success = true,
                Data = overrides,
                Message = $"{overrides.Count} haftalÄ±k istisna bulundu"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "HaftalÄ±k istisnalar getirilirken hata oluÅŸtu");
            return StatusCode(500, new ApiResponseDto<List<SessionOverrideListItemDto>>
            {
                Success = false,
                Message = "HaftalÄ±k istisnalar getirilirken bir hata oluÅŸtu"
            });
        }
    }


    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Dean,Teacher,SuperAdmin,AlfaAdmin")]
    public async Task<ActionResult<ApiResponseDto<SessionOverrideDto>>> GetById(int id)
    {
        try
        {
            var (userId, role, deptId, facId) = GetCallerContext();

            var overrideEntity = await _context.SessionTemplateOverrides
                .Include(so => so.SessionTemplate)
                    .ThenInclude(st => st.Course)
                        .ThenInclude(c => c.Department)
                .Include(so => so.OverrideClassroom)
                .Include(so => so.Creator)
                .FirstOrDefaultAsync(so => so.Id == id);

            if (overrideEntity == null)
            {
                return NotFound(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = "HaftalÄ±k istisna bulunamadÄ±",
                    MessageKey = SessionOverrideMessageKeys.NotFound
                });
            }

            if (!await SessionOverrideScopePolicy.CanModifyAsync(overrideEntity, role, userId, deptId, facId, _context))
            {
                return Forbid();
            }

            var dto = new SessionOverrideDto
            {
                Id = overrideEntity.Id,
                SessionTemplateId = overrideEntity.SessionTemplateId,
                OverrideDate = overrideEntity.OverrideDate.ToString("yyyy-MM-dd"),
                OverrideStartTime = overrideEntity.OverrideStartTime?.ToString("hh\\:mm"),
                OverrideEndTime = overrideEntity.OverrideEndTime?.ToString("hh\\:mm"),
                OverrideClassroomId = overrideEntity.OverrideClassroomId,
                OverrideClassroomName = overrideEntity.OverrideClassroom?.Name,
                OverrideBuildingName = overrideEntity.OverrideClassroom?.BuildingName,
                OverrideTeacherId = overrideEntity.OverrideTeacherId,
                IsCancelled = overrideEntity.IsCancelled,
                Notes = overrideEntity.Notes,
                IsActive = overrideEntity.IsActive,
                CreatedDate = overrideEntity.CreatedDate,
                CreatedBy = overrideEntity.CreatedBy,
                CreatedByName = $"{overrideEntity.Creator.FirstName} {overrideEntity.Creator.LastName}",
                CourseCode = overrideEntity.SessionTemplate.Course.CourseCode,
                CourseName = overrideEntity.SessionTemplate.Course.CourseName,
                TemplateDayOfWeek = overrideEntity.SessionTemplate.DayOfWeek,
                TemplateStartTime = overrideEntity.SessionTemplate.StartTime.ToString("hh\\:mm"),
                TemplateEndTime = overrideEntity.SessionTemplate.EndTime.ToString("hh\\:mm")
            };

            return Ok(new ApiResponseDto<SessionOverrideDto>
            {
                Success = true,
                Data = dto
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "HaftalÄ±k istisna detayÄ± getirilirken hata oluÅŸtu. ID: {Id}", id);
            return StatusCode(500, new ApiResponseDto<SessionOverrideDto>
            {
                Success = false,
                Message = "HaftalÄ±k istisna detayÄ± getirilirken bir hata oluÅŸtu"
            });
        }
    }


    [HttpPost]
    [Authorize(Roles = "Admin,Dean,Teacher,SuperAdmin,AlfaAdmin")]
    public async Task<ActionResult<ApiResponseDto<SessionOverrideDto>>> Create([FromBody] CreateSessionOverrideDto createDto)
    {
        try
        {
            var (userId, role, deptId, facId) = GetCallerContext();
            if (userId == 0)
            {
                return Unauthorized(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = "KullanÄ±cÄ± kimliÄŸi bulunamadÄ±"
                });
            }

            var template = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Department)
                .Include(st => st.Course)
                    .ThenInclude(c => c.Semester)
                .FirstOrDefaultAsync(st => st.Id == createDto.SessionTemplateId);

            if (template == null)
            {
                return NotFound(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = "Oturum ÅŸablonu bulunamadÄ±"
                });
            }

            if (!await SessionOverrideScopePolicy.CanCreateForTemplateAsync(createDto.SessionTemplateId, role, userId, deptId, facId, _context))
            {
                return Forbid();
            }

            if (!DateTime.TryParse(createDto.OverrideDate, out var overrideDate))
            {
                return BadRequest(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = "GeÃ§ersiz tarih formatÄ±. YYYY-MM-DD formatÄ±nda olmalÄ±dÄ±r"
                });
            }

            var boundaryResult = await SessionOverrideValidator.ValidateSemesterBoundaryAsync(_context, createDto.SessionTemplateId, overrideDate);
            if (!boundaryResult.IsValid)
            {
                return BadRequest(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = boundaryResult.Message,
                    MessageKey = boundaryResult.MessageKey
                });
            }

            var existingOverride = await _context.SessionTemplateOverrides
                .AnyAsync(so => so.SessionTemplateId == createDto.SessionTemplateId
                               && so.OverrideDate.Date == overrideDate.Date
                               && so.IsActive);

            if (existingOverride)
            {
                return BadRequest(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = "Bu tarih iÃ§in bu oturumun zaten bir istisnasÄ± mevcut",
                    MessageKey = SessionOverrideMessageKeys.Duplicate
                });
            }

            TimeSpan? overrideStartTime = null;
            TimeSpan? overrideEndTime = null;

            if (!string.IsNullOrEmpty(createDto.OverrideStartTime))
            {
                if (!TimeSpan.TryParse(createDto.OverrideStartTime, out var start))
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = "GeÃ§ersiz baÅŸlangÄ±Ã§ saati formatÄ±. HH:mm formatÄ±nda olmalÄ±dÄ±r",
                        MessageKey = SessionOverrideMessageKeys.InvalidTime
                    });
                }
                overrideStartTime = start;
            }

            if (!string.IsNullOrEmpty(createDto.OverrideEndTime))
            {
                if (!TimeSpan.TryParse(createDto.OverrideEndTime, out var end))
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = "GeÃ§ersiz bitiÅŸ saati formatÄ±. HH:mm formatÄ±nda olmalÄ±dÄ±r",
                        MessageKey = SessionOverrideMessageKeys.InvalidTime
                    });
                }
                overrideEndTime = end;
            }

            var timeResult = SessionOverrideValidator.ValidateTimeOrder(overrideStartTime, overrideEndTime);
            if (!timeResult.IsValid)
            {
                return BadRequest(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = timeResult.Message,
                    MessageKey = timeResult.MessageKey
                });
            }

            if (!createDto.IsCancelled)
            {
                var effectiveStartTime = overrideStartTime ?? template.StartTime;
                var effectiveEndTime = overrideEndTime ?? template.EndTime;
                var effectiveClassroomId = createDto.OverrideClassroomId ?? template.ClassroomId;
                var teacherId = (createDto.OverrideTeacherId ?? template.Course.TeacherId) ?? 0;

                var overrideStartDateTime = overrideDate.Date.Add(effectiveStartTime);
                var overrideEndDateTime = overrideDate.Date.Add(effectiveEndTime);

                var teacherConflict = await _conflictService.CheckSingleSessionTeacherConflictAsync(
                    teacherId, overrideStartDateTime, overrideEndDateTime, template.Course.SemesterId,
                    excludeCourseId: template.CourseId);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = $"Ã–ÄRETMEN Ã‡AKIÅMASI: {teacherConflict.Message}",
                        MessageKey = SessionOverrideMessageKeys.ConflictTeacher
                    });
                }

                var classroomConflict = await _conflictService.CheckSingleSessionClassroomConflictAsync(
                    effectiveClassroomId, overrideStartDateTime, overrideEndDateTime, template.Course.SemesterId,
                    excludeCourseId: template.CourseId);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = $"SINIF Ã‡AKIÅMASI: {classroomConflict.Message}",
                        MessageKey = SessionOverrideMessageKeys.ConflictClassroom
                    });
                }
            }

            var newOverride = new SessionTemplateOverride
            {
                SessionTemplateId = createDto.SessionTemplateId,
                OverrideDate = overrideDate.Date,
                OverrideStartTime = overrideStartTime,
                OverrideEndTime = overrideEndTime,
                OverrideClassroomId = createDto.OverrideClassroomId,
                OverrideTeacherId = createDto.OverrideTeacherId,
                Notes = createDto.Notes,
                IsCancelled = createDto.IsCancelled,
                IsActive = true,
                CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                CreatedBy = userId
            };

            _context.SessionTemplateOverrides.Add(newOverride);
            await _context.SaveChangesAsync();

            await _auditLogService.LogAsync(AuditActions.SessionOverrideCreated, userId,
                $"{template.Course.CourseCode} dersi iÃ§in {overrideDate:yyyy-MM-dd} tarihinde oturum istisnasÄ± oluÅŸturuldu",
                HttpContext, entityType: "SessionTemplateOverride", entityId: newOverride.Id);

            var overrideClassroomName = newOverride.OverrideClassroomId.HasValue
                ? await _context.Classrooms.Where(c => c.Id == newOverride.OverrideClassroomId.Value).Select(c => c.Name).FirstOrDefaultAsync()
                : null;
            await NotifyOverrideToStudentsAsync(
                newOverride.SessionTemplateId,
                "ScheduleOverrideAdded",
                SessionOverrideMessageKeys.NotifyAddedTitle,
                SessionOverrideMessageKeys.NotifyAddedBody,
                overrideDate.ToString("dd.MM.yyyy"),
                template.Course?.CourseCode,
                overrideClassroomName);

            var createdOverride = await _context.SessionTemplateOverrides
                .Include(so => so.SessionTemplate)
                    .ThenInclude(st => st.Course)
                .Include(so => so.OverrideClassroom)
                .Include(so => so.Creator)
                .FirstAsync(so => so.Id == newOverride.Id);

            var dto = new SessionOverrideDto
            {
                Id = createdOverride.Id,
                SessionTemplateId = createdOverride.SessionTemplateId,
                OverrideDate = createdOverride.OverrideDate.ToString("yyyy-MM-dd"),
                OverrideStartTime = createdOverride.OverrideStartTime?.ToString("hh\\:mm"),
                OverrideEndTime = createdOverride.OverrideEndTime?.ToString("hh\\:mm"),
                OverrideClassroomId = createdOverride.OverrideClassroomId,
                OverrideClassroomName = createdOverride.OverrideClassroom?.Name,
                OverrideBuildingName = createdOverride.OverrideClassroom?.BuildingName,
                OverrideTeacherId = createdOverride.OverrideTeacherId,
                IsCancelled = createdOverride.IsCancelled,
                Notes = createdOverride.Notes,
                IsActive = createdOverride.IsActive,
                CreatedDate = createdOverride.CreatedDate,
                CreatedBy = createdOverride.CreatedBy,
                CreatedByName = $"{createdOverride.Creator.FirstName} {createdOverride.Creator.LastName}",
                CourseCode = createdOverride.SessionTemplate.Course.CourseCode,
                CourseName = createdOverride.SessionTemplate.Course.CourseName,
                TemplateDayOfWeek = createdOverride.SessionTemplate.DayOfWeek,
                TemplateStartTime = createdOverride.SessionTemplate.StartTime.ToString("hh\\:mm"),
                TemplateEndTime = createdOverride.SessionTemplate.EndTime.ToString("hh\\:mm")
            };

            _logger.LogInformation("HaftalÄ±k istisna oluÅŸturuldu. ID: {Id}, Template: {TemplateId}, Date: {Date}",
                dto.Id, dto.SessionTemplateId, dto.OverrideDate);

            return CreatedAtAction(nameof(GetById), new { id = dto.Id }, new ApiResponseDto<SessionOverrideDto>
            {
                Success = true,
                Data = dto,
                Message = "HaftalÄ±k istisna baÅŸarÄ±yla oluÅŸturuldu"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "HaftalÄ±k istisna oluÅŸturulurken hata oluÅŸtu");
            return StatusCode(500, new ApiResponseDto<SessionOverrideDto>
            {
                Success = false,
                Message = "HaftalÄ±k istisna oluÅŸturulurken bir hata oluÅŸtu"
            });
        }
    }


    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Dean,Teacher,SuperAdmin,AlfaAdmin")]
    public async Task<ActionResult<ApiResponseDto<SessionOverrideDto>>> Update(int id, [FromBody] UpdateSessionOverrideDto updateDto)
    {
        try
        {
            var (userId, role, deptId, facId) = GetCallerContext();

            var overrideEntity = await _context.SessionTemplateOverrides
                .Include(so => so.SessionTemplate)
                    .ThenInclude(st => st.Course)
                        .ThenInclude(c => c.Department)
                .Include(so => so.SessionTemplate)
                    .ThenInclude(st => st.Course)
                        .ThenInclude(c => c.Semester)
                .Include(so => so.OverrideClassroom)
                .Include(so => so.Creator)
                .FirstOrDefaultAsync(so => so.Id == id);

            if (overrideEntity == null)
            {
                return NotFound(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = "HaftalÄ±k istisna bulunamadÄ±",
                    MessageKey = SessionOverrideMessageKeys.NotFound
                });
            }

            if (!await SessionOverrideScopePolicy.CanModifyAsync(overrideEntity, role, userId, deptId, facId, _context))
            {
                return Forbid();
            }

            TimeSpan? newStartTime = overrideEntity.OverrideStartTime;
            TimeSpan? newEndTime = overrideEntity.OverrideEndTime;

            if (updateDto.OverrideStartTime != null)
            {
                if (!TimeSpan.TryParse(updateDto.OverrideStartTime, out var start))
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = "GeÃ§ersiz baÅŸlangÄ±Ã§ saati formatÄ±",
                        MessageKey = SessionOverrideMessageKeys.InvalidTime
                    });
                }
                newStartTime = start;
            }

            if (updateDto.OverrideEndTime != null)
            {
                if (!TimeSpan.TryParse(updateDto.OverrideEndTime, out var end))
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = "GeÃ§ersiz bitiÅŸ saati formatÄ±",
                        MessageKey = SessionOverrideMessageKeys.InvalidTime
                    });
                }
                newEndTime = end;
            }

            var timeResult = SessionOverrideValidator.ValidateTimeOrder(newStartTime, newEndTime);
            if (!timeResult.IsValid)
            {
                return BadRequest(new ApiResponseDto<SessionOverrideDto>
                {
                    Success = false,
                    Message = timeResult.Message,
                    MessageKey = timeResult.MessageKey
                });
            }

            var willBeCancelled = updateDto.IsCancelled ?? overrideEntity.IsCancelled;
            if (!willBeCancelled)
            {
                var effectiveClassroomId = updateDto.OverrideClassroomId ?? overrideEntity.OverrideClassroomId ?? overrideEntity.SessionTemplate.ClassroomId;
                var effectiveTeacherId = (updateDto.OverrideTeacherId ?? overrideEntity.OverrideTeacherId ?? overrideEntity.SessionTemplate.Course.TeacherId) ?? 0;
                var effectiveStart = newStartTime ?? overrideEntity.SessionTemplate.StartTime;
                var effectiveEnd = newEndTime ?? overrideEntity.SessionTemplate.EndTime;

                var startDt = overrideEntity.OverrideDate.Date.Add(effectiveStart);
                var endDt = overrideEntity.OverrideDate.Date.Add(effectiveEnd);

                var teacherConflict = await _conflictService.CheckSingleSessionTeacherConflictAsync(
                    effectiveTeacherId, startDt, endDt, overrideEntity.SessionTemplate.Course.SemesterId,
                    excludeCourseId: overrideEntity.SessionTemplate.CourseId);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = $"Ã–ÄRETMEN Ã‡AKIÅMASI: {teacherConflict.Message}",
                        MessageKey = SessionOverrideMessageKeys.ConflictTeacher
                    });
                }

                var classroomConflict = await _conflictService.CheckSingleSessionClassroomConflictAsync(
                    effectiveClassroomId, startDt, endDt, overrideEntity.SessionTemplate.Course.SemesterId,
                    excludeCourseId: overrideEntity.SessionTemplate.CourseId);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(new ApiResponseDto<SessionOverrideDto>
                    {
                        Success = false,
                        Message = $"SINIF Ã‡AKIÅMASI: {classroomConflict.Message}",
                        MessageKey = SessionOverrideMessageKeys.ConflictClassroom
                    });
                }
            }

            overrideEntity.OverrideStartTime = newStartTime;
            overrideEntity.OverrideEndTime = newEndTime;

            if (updateDto.OverrideClassroomId.HasValue)
                overrideEntity.OverrideClassroomId = updateDto.OverrideClassroomId.Value;

            if (updateDto.OverrideTeacherId.HasValue)
                overrideEntity.OverrideTeacherId = updateDto.OverrideTeacherId.Value;

            if (updateDto.IsCancelled.HasValue)
                overrideEntity.IsCancelled = updateDto.IsCancelled.Value;

            if (updateDto.Notes != null)
                overrideEntity.Notes = updateDto.Notes;

            if (updateDto.IsActive.HasValue)
                overrideEntity.IsActive = updateDto.IsActive.Value;

            await _context.SaveChangesAsync();

            if (userId != 0)
            {
                await _auditLogService.LogAsync(AuditActions.SessionOverrideUpdated, userId,
                    $"{overrideEntity.SessionTemplate.Course.CourseCode} dersi iÃ§in {overrideEntity.OverrideDate:yyyy-MM-dd} tarihindeki oturum istisnasÄ± gÃ¼ncellendi",
                    HttpContext, entityType: "SessionTemplateOverride", entityId: overrideEntity.Id);

                await NotifyOverrideToStudentsAsync(
                    overrideEntity.SessionTemplateId,
                    "ScheduleOverrideChanged",
                    SessionOverrideMessageKeys.NotifyChangedTitle,
                    SessionOverrideMessageKeys.NotifyChangedBody,
                    overrideEntity.OverrideDate.ToString("dd.MM.yyyy"),
                    overrideEntity.SessionTemplate.Course?.CourseCode,
                    overrideEntity.OverrideClassroom?.Name);
            }

            var dto = new SessionOverrideDto
            {
                Id = overrideEntity.Id,
                SessionTemplateId = overrideEntity.SessionTemplateId,
                OverrideDate = overrideEntity.OverrideDate.ToString("yyyy-MM-dd"),
                OverrideStartTime = overrideEntity.OverrideStartTime?.ToString("hh\\:mm"),
                OverrideEndTime = overrideEntity.OverrideEndTime?.ToString("hh\\:mm"),
                OverrideClassroomId = overrideEntity.OverrideClassroomId,
                OverrideClassroomName = overrideEntity.OverrideClassroom?.Name,
                OverrideBuildingName = overrideEntity.OverrideClassroom?.BuildingName,
                OverrideTeacherId = overrideEntity.OverrideTeacherId,
                IsCancelled = overrideEntity.IsCancelled,
                Notes = overrideEntity.Notes,
                IsActive = overrideEntity.IsActive,
                CreatedDate = overrideEntity.CreatedDate,
                CreatedBy = overrideEntity.CreatedBy,
                CreatedByName = $"{overrideEntity.Creator.FirstName} {overrideEntity.Creator.LastName}",
                CourseCode = overrideEntity.SessionTemplate.Course.CourseCode,
                CourseName = overrideEntity.SessionTemplate.Course.CourseName,
                TemplateDayOfWeek = overrideEntity.SessionTemplate.DayOfWeek,
                TemplateStartTime = overrideEntity.SessionTemplate.StartTime.ToString("hh\\:mm"),
                TemplateEndTime = overrideEntity.SessionTemplate.EndTime.ToString("hh\\:mm")
            };

            _logger.LogInformation("HaftalÄ±k istisna gÃ¼ncellendi. ID: {Id}", id);

            return Ok(new ApiResponseDto<SessionOverrideDto>
            {
                Success = true,
                Data = dto,
                Message = "HaftalÄ±k istisna baÅŸarÄ±yla gÃ¼ncellendi"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "HaftalÄ±k istisna gÃ¼ncellenirken hata oluÅŸtu. ID: {Id}", id);
            return StatusCode(500, new ApiResponseDto<SessionOverrideDto>
            {
                Success = false,
                Message = "HaftalÄ±k istisna gÃ¼ncellenirken bir hata oluÅŸtu"
            });
        }
    }


    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,Dean,Teacher,SuperAdmin,AlfaAdmin")]
    public async Task<ActionResult<ApiResponseDto<object>>> Delete(int id)
    {
        try
        {
            var (userId, role, deptId, facId) = GetCallerContext();

            var overrideEntity = await _context.SessionTemplateOverrides
                .Include(so => so.SessionTemplate)
                    .ThenInclude(st => st.Course)
                        .ThenInclude(c => c.Department)
                .FirstOrDefaultAsync(so => so.Id == id);

            if (overrideEntity == null)
            {
                return NotFound(new ApiResponseDto<object>
                {
                    Success = false,
                    Message = "HaftalÄ±k istisna bulunamadÄ±",
                    MessageKey = SessionOverrideMessageKeys.NotFound
                });
            }

            if (!await SessionOverrideScopePolicy.CanModifyAsync(overrideEntity, role, userId, deptId, facId, _context))
            {
                return Forbid();
            }

            overrideEntity.IsActive = false;
            await _context.SaveChangesAsync();

            if (userId != 0)
            {
                await _auditLogService.LogAsync(AuditActions.SessionOverrideDeleted, userId,
                    $"Oturum ID {overrideEntity.SessionTemplateId} iÃ§in {overrideEntity.OverrideDate:yyyy-MM-dd} tarihindeki istisna silindi",
                    HttpContext, entityType: "SessionTemplateOverride", entityId: overrideEntity.Id);

                await NotifyOverrideToStudentsAsync(
                    overrideEntity.SessionTemplateId,
                    "ScheduleOverrideRemoved",
                    SessionOverrideMessageKeys.NotifyRemovedTitle,
                    SessionOverrideMessageKeys.NotifyRemovedBody,
                    overrideEntity.OverrideDate.ToString("dd.MM.yyyy"),
                    null,
                    null);
            }

            _logger.LogInformation("HaftalÄ±k istisna silindi. ID: {Id}", id);

            return Ok(new ApiResponseDto<object>
            {
                Success = true,
                Message = "HaftalÄ±k istisna baÅŸarÄ±yla silindi. Oturum ÅŸablon deÄŸerlerine geri dÃ¶ner."
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "HaftalÄ±k istisna silinirken hata oluÅŸtu. ID: {Id}", id);
            return StatusCode(500, new ApiResponseDto<object>
            {
                Success = false,
                Message = "HaftalÄ±k istisna silinirken bir hata oluÅŸtu"
            });
        }
    }
}
