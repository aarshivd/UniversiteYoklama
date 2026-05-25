using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class AuditLogService : IAuditLogService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<AuditLogService> _logger;
        private readonly ISystemTimeService _timeService;
        private readonly AuditLogBatchProcessor? _batchProcessor;

        private static readonly Dictionary<string, string[]> CategoryPrefixes = new()
        {
            ["device"] = ["DEVICE_", "MW_DEVICE_"],
            ["auth"] = ["LOGIN_", "TOKEN_", "MW_TOKEN_"],
            ["course"] = ["COURSE_"],
            ["user"] = ["USER_"],
            ["attendance"] = ["SESSION_STARTED", "SESSION_ENDED", "SESSION_FINALIZED", "ATTENDANCE_"],
            ["classroom"] = ["CLASSROOM_"],
            ["semester"] = ["SEMESTER_"],
            ["excuse"] = ["EXCUSE_"],
            ["override"] = ["SESSION_OVERRIDE_", "SINGLE_SESSION_", "SESSION_TEMPLATE_"],
            ["faculty"] = ["FACULTY_", "DEPARTMENT_"],
            ["qr"] = ["QR_CODE_"],
            ["absence"] = ["ABSENCE_"]
        };

        public AuditLogService(
            ApplicationDbContext context,
            ILogger<AuditLogService> logger,
            ISystemTimeService timeService,
            AuditLogBatchProcessor? batchProcessor = null)
        {
            _context = context;
            _logger = logger;
            _timeService = timeService;
            _batchProcessor = batchProcessor;
        }

        public async Task LogAsync(
            string action,
            int? userId,
            string? details,
            HttpContext? httpContext = null,
            bool isSuccess = true,
            string? errorMessage = null,
            string? entityType = null,
            int? entityId = null,
            string? deviceHash = null,
            string? metadata = null)
        {
            try
            {
                string? ipAddress = null;
                string? userAgent = null;
                string? endpoint = null;
                string? httpMethod = null;

                if (httpContext != null)
                {
                    ipAddress = httpContext.Connection.RemoteIpAddress?.ToString();
                    userAgent = httpContext.Request.Headers.UserAgent.ToString();
                    endpoint = httpContext.Request.Path.ToString();
                    httpMethod = httpContext.Request.Method;
                }

                var auditLog = new AuditLog
                {
                    UserId = userId,
                    Action = action,
                    Details = details,
                    IpAddress = ipAddress,
                    UserAgent = userAgent?.Length > 500 ? userAgent[..500] : userAgent,
                    Endpoint = endpoint,
                    HttpMethod = httpMethod,
                    IsSuccess = isSuccess,
                    ErrorMessage = errorMessage,
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    EntityType = entityType,
                    EntityId = entityId,
                    DeviceHash = deviceHash,
                    Metadata = metadata
                };

                if (_batchProcessor != null && _batchProcessor.TryEnqueue(auditLog))
                {
                    return;
                }

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Audit log kaydÄ± oluÅŸturulamadÄ±: {Action}", action);
            }
        }

        public async Task<(List<DeviceAuditLogDto> Logs, int TotalCount)> GetLogsAsync(AuditLogFilterDto filter)
        {
            var query = _context.AuditLogs
                .Include(a => a.User)
                    .ThenInclude(u => u!.Department)
                .Include(a => a.User)
                    .ThenInclude(u => u!.Faculty)
                .AsQueryable();

            if (filter.UserId.HasValue)
                query = query.Where(a => a.UserId == filter.UserId);

            if (filter.DepartmentId.HasValue)
                query = query.Where(a => a.User != null && a.User.DepartmentId == filter.DepartmentId);

            if (filter.FacultyId.HasValue)
                query = query.Where(a => a.User != null && a.User.FacultyId == filter.FacultyId);

            if (!string.IsNullOrEmpty(filter.Action))
                query = query.Where(a => a.Action == filter.Action);

            if (!string.IsNullOrEmpty(filter.Category) && CategoryPrefixes.TryGetValue(filter.Category, out var prefixes))
            {
                query = query.Where(a => prefixes.Any(p => a.Action.StartsWith(p)));
            }

            if (filter.StartDate.HasValue)
                query = query.Where(a => a.CreatedAt >= filter.StartDate);

            if (filter.EndDate.HasValue)
                query = query.Where(a => a.CreatedAt <= filter.EndDate.Value.AddDays(1));

            if (filter.IsSuccess.HasValue)
                query = query.Where(a => a.IsSuccess == filter.IsSuccess);

            if (!string.IsNullOrEmpty(filter.SearchTerm))
            {
                var searchLower = filter.SearchTerm.ToLower();
                query = query.Where(a =>
                    (a.User != null && (
                        a.User.Email.ToLower().Contains(searchLower) ||
                        a.User.FirstName.ToLower().Contains(searchLower) ||
                        a.User.LastName.ToLower().Contains(searchLower)
                    )) ||
                    (a.Details != null && a.Details.ToLower().Contains(searchLower)) ||
                    a.Action.ToLower().Contains(searchLower)
                );
            }

            var totalCount = await query.CountAsync();

            var logs = await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip(filter.Skip)
                .Take(filter.PageSize)
                .Select(a => new DeviceAuditLogDto
                {
                    Id = a.Id,
                    UserId = a.UserId,
                    UserName = a.User != null ? $"{a.User.FirstName} {a.User.LastName}" : null,
                    UserEmail = a.User != null ? a.User.Email : null,
                    Action = a.Action,
                    Details = a.Details,
                    IpAddress = a.IpAddress,
                    Endpoint = a.Endpoint,
                    IsSuccess = a.IsSuccess,
                    ErrorMessage = a.ErrorMessage,
                    CreatedAt = a.CreatedAt,
                    DeviceHashSuffix = a.DeviceHash != null && a.DeviceHash.Length > 8
                        ? a.DeviceHash.Substring(a.DeviceHash.Length - 8)
                        : a.DeviceHash
                })
                .ToListAsync();

            return (logs, totalCount);
        }

        public async Task<AuditLogSummaryDto> GetSummaryAsync(DateTime? startDate = null, DateTime? endDate = null)
        {
            var query = _context.AuditLogs.AsQueryable();

            if (startDate.HasValue)
                query = query.Where(a => a.CreatedAt >= startDate);
            if (endDate.HasValue)
                query = query.Where(a => a.CreatedAt <= endDate.Value.AddDays(1));

            var today = _timeService.GetNow().Date;

            var summary = await query
                .GroupBy(_ => 1)
                .Select(g => new AuditLogSummaryDto
                {
                    TotalLogs = g.Count(),
                    TodayLogs = g.Count(a => a.CreatedAt >= today),
                    SuccessCount = g.Count(a => a.IsSuccess),
                    FailureCount = g.Count(a => !a.IsSuccess),
                    DeviceActions = g.Count(a => a.Action.StartsWith("DEVICE_") || a.Action.StartsWith("MW_DEVICE_")),
                    CourseActions = g.Count(a => a.Action.StartsWith("COURSE_")),
                    AttendanceActions = g.Count(a =>
                        a.Action == "SESSION_STARTED" ||
                        a.Action == "SESSION_ENDED" ||
                        a.Action == "SESSION_FINALIZED" ||
                        a.Action.StartsWith("ATTENDANCE_")),
                    UserActions = g.Count(a => a.Action.StartsWith("USER_"))
                })
                .FirstOrDefaultAsync();

            return summary ?? new AuditLogSummaryDto();
        }
    }
}
