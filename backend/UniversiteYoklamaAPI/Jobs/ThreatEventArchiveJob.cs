using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class ThreatEventArchiveJob : IJob
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ThreatEventArchiveJob> _logger;
        private const int ArchiveDays = 30;
        private const int PurgeMonths = 7;
        private const int BatchSize = 1000;

        public ThreatEventArchiveJob(ApplicationDbContext context, ILogger<ThreatEventArchiveJob> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            var archiveCutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddDays(-ArchiveDays);
            var purgeCutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMonths(-PurgeMonths);

            _logger.LogInformation("ThreatEventArchiveJob baÅŸlatÄ±ldÄ±. ArÅŸiv kesimi: {ArchiveCutoff}, Silme kesimi: {PurgeCutoff}",
                archiveCutoff, purgeCutoff);

            var totalMoved = 0;

            while (true)
            {
                var batch = await _context.ThreatEvents
                    .Where(t => t.CreatedAt < archiveCutoff)
                    .OrderBy(t => t.Id)
                    .Take(BatchSize)
                    .AsNoTracking()
                    .ToListAsync(context.CancellationToken);

                if (batch.Count == 0) break;

                var archives = batch.Select(t => new ThreatEventArchive
                {
                    UserId = t.UserId,
                    DeviceFingerprintHash = t.DeviceFingerprintHash,
                    ThreatType = t.ThreatType,
                    Severity = t.Severity,
                    IpAddress = t.IpAddress,
                    UserAgent = t.UserAgent,
                    Platform = t.Platform,
                    CreatedAt = t.CreatedAt,
                    ArchivedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                }).ToList();

                await _context.ThreatEventsArchive.AddRangeAsync(archives, context.CancellationToken);

                var ids = batch.Select(t => t.Id).ToList();
                await _context.ThreatEvents
                    .Where(t => ids.Contains(t.Id))
                    .ExecuteDeleteAsync(context.CancellationToken);

                await _context.SaveChangesAsync(context.CancellationToken);

                totalMoved += batch.Count;
                _logger.LogInformation("ThreatEventArchiveJob: {Count} kayÄ±t arÅŸivlendi (toplam: {Total})",
                    batch.Count, totalMoved);

                await Task.Delay(100, context.CancellationToken);
            }

            _logger.LogInformation("ThreatEventArchiveJob arÅŸivleme tamamlandÄ±. Toplam: {Total}", totalMoved);

            var purgedCount = await _context.ThreatEventsArchive
                .Where(a => a.ArchivedAt < purgeCutoff)
                .ExecuteDeleteAsync(context.CancellationToken);

            _logger.LogInformation("ThreatEventArchiveJob: {Count} eski arÅŸiv kaydÄ± silindi (7 aydan eski).", purgedCount);
        }
    }
}
