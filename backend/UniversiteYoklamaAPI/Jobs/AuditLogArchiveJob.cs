using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class AuditLogArchiveJob : IJob
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<AuditLogArchiveJob> _logger;
        private const int ArchiveDays = 90;
        private const int BatchSize = 1000;

        public AuditLogArchiveJob(ApplicationDbContext context, ILogger<AuditLogArchiveJob> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            var cutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddDays(-ArchiveDays);
            _logger.LogInformation("AuditLogArchiveJob baÅŸlatÄ±ldÄ±. Kesim tarihi: {Cutoff}", cutoff);

            var totalMoved = 0;

            while (true)
            {
                var batch = await _context.AuditLogs
                    .Where(a => a.CreatedAt < cutoff)
                    .OrderBy(a => a.Id)
                    .Take(BatchSize)
                    .AsNoTracking()
                    .ToListAsync(context.CancellationToken);

                if (batch.Count == 0) break;

                var archives = batch.Select(a => new AuditLogArchive
                {
                    Id = a.Id,
                    UserId = a.UserId,
                    Action = a.Action,
                    Details = a.Details,
                    IpAddress = a.IpAddress,
                    UserAgent = a.UserAgent,
                    Endpoint = a.Endpoint,
                    HttpMethod = a.HttpMethod,
                    IsSuccess = a.IsSuccess,
                    ErrorMessage = a.ErrorMessage,
                    CreatedAt = a.CreatedAt,
                    EntityType = a.EntityType,
                    EntityId = a.EntityId,
                    DeviceHash = a.DeviceHash,
                    Metadata = a.Metadata,
                    ArchivedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                }).ToList();

                await _context.AuditLogArchives.AddRangeAsync(archives, context.CancellationToken);

                var ids = batch.Select(a => a.Id).ToList();
                await _context.AuditLogs
                    .Where(a => ids.Contains(a.Id))
                    .ExecuteDeleteAsync(context.CancellationToken);

                await _context.SaveChangesAsync(context.CancellationToken);

                totalMoved += batch.Count;
                _logger.LogInformation("AuditLogArchiveJob: {Count} kayÄ±t arÅŸivlendi (toplam: {Total})", batch.Count, totalMoved);

                await Task.Delay(100, context.CancellationToken);
            }

            _logger.LogInformation("AuditLogArchiveJob tamamlandÄ±. Toplam arÅŸivlenen: {Total}", totalMoved);
        }
    }
}
