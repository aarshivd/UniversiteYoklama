using System.Threading.Channels;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public sealed class AuditLogBatchProcessor : BackgroundService
    {
        private const int BatchSize = 100;
        private const int ChannelCapacity = 10_000;
        private static readonly TimeSpan BatchWindow = TimeSpan.FromMilliseconds(500);

        private readonly Channel<AuditLog> _channel;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AuditLogBatchProcessor> _logger;

        public AuditLogBatchProcessor(
            IServiceScopeFactory scopeFactory,
            ILogger<AuditLogBatchProcessor> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
            _channel = Channel.CreateBounded<AuditLog>(new BoundedChannelOptions(ChannelCapacity)
            {
                FullMode = BoundedChannelFullMode.DropOldest,
                SingleReader = true,
                SingleWriter = false,
            });
        }

        public bool TryEnqueue(AuditLog log) => _channel.Writer.TryWrite(log);

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("AuditLogBatchProcessor started (batchSize={BatchSize}, window={Window}ms, capacity={Capacity}).",
                BatchSize, BatchWindow.TotalMilliseconds, ChannelCapacity);

            await foreach (var first in _channel.Reader.ReadAllAsync(stoppingToken))
            {
                var batch = new List<AuditLog>(BatchSize) { first };
                using var batchCts = CancellationTokenSource.CreateLinkedTokenSource(stoppingToken);
                batchCts.CancelAfter(BatchWindow);
                try
                {
                    while (batch.Count < BatchSize)
                    {
                        if (!await _channel.Reader.WaitToReadAsync(batchCts.Token)) break;
                        while (batch.Count < BatchSize && _channel.Reader.TryRead(out var item))
                            batch.Add(item);
                    }
                }
                catch (OperationCanceledException) when (batchCts.IsCancellationRequested && !stoppingToken.IsCancellationRequested)
                {
                }

                await FlushBatchAsync(batch, stoppingToken);
            }
        }

        private async Task FlushBatchAsync(List<AuditLog> batch, CancellationToken ct)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                await db.AuditLogs.AddRangeAsync(batch, ct);
                await db.SaveChangesAsync(ct);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "AuditLog batch flush failed; dropped {Count} entries.", batch.Count);
            }
        }

        public override async Task StopAsync(CancellationToken cancellationToken)
        {
            _channel.Writer.TryComplete();
            await base.StopAsync(cancellationToken);
        }
    }
}
