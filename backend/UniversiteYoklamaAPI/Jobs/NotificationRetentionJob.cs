using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class NotificationRetentionJob : IJob
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<NotificationRetentionJob> _logger;
        private readonly IConfiguration _config;
        private readonly IAuditLogService _auditLogService;

        public NotificationRetentionJob(
            ApplicationDbContext context,
            ILogger<NotificationRetentionJob> logger,
            IConfiguration config,
            IAuditLogService auditLogService)
        {
            _context = context;
            _logger = logger;
            _config = config;
            _auditLogService = auditLogService;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            var retentionEnabled = _config.GetValue<bool>("Notifications:RetentionEnabled", false);
            if (!retentionEnabled)
            {
                _logger.LogInformation("NotificationRetentionJob: Retention devre dÄ±ÅŸÄ± (opt-in).");
                return;
            }

            var retentionDays = _config.GetValue<int>("Notifications:RetentionDays", 90);
            var cutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddDays(-retentionDays);

            _logger.LogInformation(
                "NotificationRetentionJob baÅŸlatÄ±ldÄ±. Kesim: {Cutoff}, gÃ¼n: {Days}",
                cutoff, retentionDays);

            int softDeletedCount;
            int purgedCount;

            try
            {
                softDeletedCount = await _context.Notifications
                    .IgnoreQueryFilters()
                    .Where(n => !n.IsDeleted && n.IsRead && n.CreatedAt < cutoff)
                    .ExecuteUpdateAsync(s => s.SetProperty(n => n.IsDeleted, true),
                        context.CancellationToken);

                purgedCount = await _context.Notifications
                    .IgnoreQueryFilters()
                    .Where(n => n.IsDeleted && n.CreatedAt < cutoff.AddDays(-30))
                    .ExecuteDeleteAsync(context.CancellationToken);

                _logger.LogInformation(
                    "NotificationRetentionJob tamamlandÄ±. Soft-delete: {SoftDeleted}, Purge: {Purged}",
                    softDeletedCount, purgedCount);

                try
                {
                    await _auditLogService.LogAsync(
                        AuditActions.NotificationRetentionRun,
                        null,
                        $"Retention Ã¶zeti â€” Soft-delete: {softDeletedCount}, Purge: {purgedCount}, cutoff: {cutoff:yyyy-MM-dd}",
                        entityType: "Notification",
                        entityId: null);
                }
                catch (Exception auditEx)
                {
                    _logger.LogWarning(auditEx, "Retention audit log failed");
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "NotificationRetentionJob failed");
            }
        }
    }
}
