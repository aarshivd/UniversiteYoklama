using Microsoft.AspNetCore.Http;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAuditLogService
    {
        /// <summary>
        /// Audit log kaydı oluşturur.
        /// HttpContext'ten IP, UserAgent, Endpoint, HttpMethod otomatik alınır.
        /// </summary>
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

        /// <summary>
        /// Audit logları getirir (paginated, filtered)
        /// </summary>
        Task<(List<DeviceAuditLogDto> Logs, int TotalCount)> GetLogsAsync(AuditLogFilterDto filter);

        /// <summary>
        /// Audit log özet istatistikleri
        /// </summary>
        Task<AuditLogSummaryDto> GetSummaryAsync(DateTime? startDate = null, DateTime? endDate = null);
    }
}
