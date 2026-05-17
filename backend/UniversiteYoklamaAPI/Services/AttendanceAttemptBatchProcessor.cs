using System.Threading.Channels;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public sealed class AttendanceAttemptBatchProcessor : BackgroundService
    {
        private const int BatchSize = 100;
        private const int ChannelCapacity = 5_000;
        private static readonly TimeSpan BatchWindow = TimeSpan.FromMilliseconds(200);

        private readonly Channel<AttendanceAttempt> _channel;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AttendanceAttemptBatchProcessor> _logger;

        public AttendanceAttemptBatchProcessor(
            IServiceScopeFactory scopeFactory,
            ILogger<AttendanceAttemptBatchProcessor> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
            _channel = Channel.CreateBounded<AttendanceAttempt>(new BoundedChannelOptions(ChannelCapacity)
            {
                FullMode = BoundedChannelFullMode.DropOldest,
                SingleReader = true,
                SingleWriter = false,
            });
        }

        public bool TryEnqueue(AttendanceAttempt attempt) => _channel.Writer.TryWrite(attempt);

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation(
                "AttendanceAttemptBatchProcessor started (batchSize={BatchSize}, window={Window}ms).",
                BatchSize, BatchWindow.TotalMilliseconds);

            await foreach (var first in _channel.Reader.ReadAllAsync(stoppingToken))
            {
                var batch = new List<AttendanceAttempt>(BatchSize) { first };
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

        private async Task FlushBatchAsync(List<AttendanceAttempt> batch, CancellationToken ct)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                await db.AttendanceAttempts.AddRangeAsync(batch, ct);
                await db.SaveChangesAsync(ct);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "AttendanceAttempt batch flush failed; dropped {Count} entries.", batch.Count);
            }
        }

        public override async Task StopAsync(CancellationToken cancellationToken)
        {
            _channel.Writer.TryComplete();
            await base.StopAsync(cancellationToken);
        }
    }
}
