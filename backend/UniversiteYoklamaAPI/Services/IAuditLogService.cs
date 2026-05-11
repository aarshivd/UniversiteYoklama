using Microsoft.AspNetCore.Http;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAuditLogService
    {
        Task LogAsync(
            string action,
            int? userId,
            string? details,
            HttpContext? httpContext = null,
            bool isSuccess = true,
            string? errorMessage = null,
            string? entityType = null,
            int? entityId = null,
            string? deviceHash = null,
            string? metadata = null);

        Task<(List<DeviceAuditLogDto> Logs, int TotalCount)> GetLogsAsync(AuditLogFilterDto filter);

        Task<AuditLogSummaryDto> GetSummaryAsync(DateTime? startDate = null, DateTime? endDate = null);
    }
}
