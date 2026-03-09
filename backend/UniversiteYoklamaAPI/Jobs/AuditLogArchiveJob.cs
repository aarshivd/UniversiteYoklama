using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Jobs
{
    /// <summary>
    /// Her gece 02:00'de çalışır.
    /// 90 günden eski AuditLog kayıtlarını AuditLogArchive tablosuna taşır ve siler.
    /// </summary>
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
            var cutoff = DateTime.UtcNow.AddDays(-ArchiveDays);
            _logger.LogInformation("AuditLogArchiveJob başlatıldı. Kesim tarihi: {Cutoff}", cutoff);

            var totalMoved = 0;

            while (true)
            {
                // Batch'ler halinde işle — büyük tablolarda lock süresini kısaltır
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
                    ArchivedAt = DateTime.UtcNow,
                }).ToList();

                // INSERT INTO AuditLogsArchive
                await _context.AuditLogArchives.AddRangeAsync(archives, context.CancellationToken);

                // DELETE FROM AuditLogs
                var ids = batch.Select(a => a.Id).ToList();
                await _context.AuditLogs
                    .Where(a => ids.Contains(a.Id))
                    .ExecuteDeleteAsync(context.CancellationToken);

                await _context.SaveChangesAsync(context.CancellationToken);

                totalMoved += batch.Count;
                _logger.LogInformation("AuditLogArchiveJob: {Count} kayıt arşivlendi (toplam: {Total})", batch.Count, totalMoved);

                // Kısa bekleme — DB üzerindeki yükü dağıt
                await Task.Delay(100, context.CancellationToken);
            }

            _logger.LogInformation("AuditLogArchiveJob tamamlandı. Toplam arşivlenen: {Total}", totalMoved);
        }
    }
}
