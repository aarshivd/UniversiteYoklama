using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class DataRetentionJob : IJob
    {
        private readonly ApplicationDbContext _context;
        private readonly DataAnonymizationService _anonymizationService;
        private readonly ILogger<DataRetentionJob> _logger;

        private const int AnonymizeAfterYears = 2;
        private const int DeleteArchiveAfterYears = 5;

        public DataRetentionJob(
            ApplicationDbContext context,
            DataAnonymizationService anonymizationService,
            ILogger<DataRetentionJob> logger)
        {
            _context = context;
            _anonymizationService = anonymizationService;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            _logger.LogInformation("DataRetentionJob started");

            await AnonymizeInactiveUsers(context.CancellationToken);
            await DeleteOldAuditArchives(context.CancellationToken);

            _logger.LogInformation("DataRetentionJob completed");
        }

        private async Task AnonymizeInactiveUsers(CancellationToken ct)
        {
            var cutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddYears(-AnonymizeAfterYears);

            var userIds = await _context.Users
                .Where(u => !u.IsActive
                    && u.UpdatedDate < cutoff
                    && !u.Email.EndsWith("@anonymous.local"))
                .Select(u => u.Id)
                .ToListAsync(ct);

            if (userIds.Count == 0)
            {
                _logger.LogInformation("DataRetentionJob: no users to anonymize");
                return;
            }

            _logger.LogInformation("DataRetentionJob: anonymizing {Count} inactive users", userIds.Count);

            foreach (var userId in userIds)
            {
                ct.ThrowIfCancellationRequested();
                await _anonymizationService.AnonymizeUserAsync(userId);
            }

            _logger.LogInformation("DataRetentionJob: anonymization complete for {Count} users", userIds.Count);
        }

        private async Task DeleteOldAuditArchives(CancellationToken ct)
        {
            var cutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddYears(-DeleteArchiveAfterYears);

            var deletedCount = await _context.AuditLogArchives
                .Where(a => a.CreatedAt < cutoff)
                .ExecuteDeleteAsync(ct);

            if (deletedCount > 0)
                _logger.LogInformation("DataRetentionJob: deleted {Count} old audit log archives", deletedCount);
        }
    }
}
