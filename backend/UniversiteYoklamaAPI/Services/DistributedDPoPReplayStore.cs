using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Caching.Distributed;
using Polly;
using Polly.CircuitBreaker;
using Polly.Fallback;

namespace UniversiteYoklamaAPI.Services
{
    public class DistributedDPoPReplayStore : IDPoPReplayStore
    {
        private readonly IDistributedCache _cache;
        private readonly MemoryDPoPReplayStore _fallback;
        private readonly ILogger<DistributedDPoPReplayStore> _logger;
        private readonly ResiliencePipeline<bool> _pipeline;
        private const string KeyPrefix = "dpop:jti:";

        public DistributedDPoPReplayStore(
            IDistributedCache cache,
            MemoryDPoPReplayStore fallback,
            ILogger<DistributedDPoPReplayStore> logger)
        {
            _cache = cache;
            _fallback = fallback;
            _logger = logger;

            _pipeline = new ResiliencePipelineBuilder<bool>()
                .AddFallback(new FallbackStrategyOptions<bool>
                {
                    ShouldHandle = new PredicateBuilder<bool>()
                        .Handle<Exception>(),
                    FallbackAction = async args =>
                    {
                        var (jti, lifetime) = args.Context.Properties.GetValue(FallbackArgsKey, (string.Empty, TimeSpan.Zero));
                        var consumed = await _fallback.TryConsumeAsync(jti, lifetime);
                        return Outcome.FromResult(consumed);
                    },
                    OnFallback = args =>
                    {
                        _logger.LogWarning(
                            args.Outcome.Exception,
                            "DPoP distributed cache failed; using in-memory fallback");
                        return ValueTask.CompletedTask;
                    },
                })
                .AddCircuitBreaker(new CircuitBreakerStrategyOptions<bool>
                {
                    FailureRatio = 1.0,
                    MinimumThroughput = 5,
                    SamplingDuration = TimeSpan.FromSeconds(30),
                    BreakDuration = TimeSpan.FromSeconds(30),
                    ShouldHandle = new PredicateBuilder<bool>().Handle<Exception>(),
                    OnOpened = args =>
                    {
                        _logger.LogWarning(
                            "DPoP distributed cache circuit OPENED for {BreakDuration}s — falling back to in-memory store",
                            args.BreakDuration.TotalSeconds);
                        return ValueTask.CompletedTask;
                    },
                    OnClosed = _ =>
                    {
                        _logger.LogInformation("DPoP distributed cache circuit CLOSED — distributed store is healthy again");
                        return ValueTask.CompletedTask;
                    },
                    OnHalfOpened = _ =>
                    {
                        _logger.LogInformation("DPoP distributed cache circuit HALF-OPEN — probing distributed store");
                        return ValueTask.CompletedTask;
                    },
                })
                .Build();
        }

        private static readonly ResiliencePropertyKey<(string, TimeSpan)> FallbackArgsKey =
            new("dpop.fallback.args");

        public async Task<bool> TryConsumeAsync(string jti, TimeSpan lifetime)
        {
            if (string.IsNullOrWhiteSpace(jti))
                return false;

            var context = ResilienceContextPool.Shared.Get();
            try
            {
                context.Properties.Set(FallbackArgsKey, (jti, lifetime));
                return await _pipeline.ExecuteAsync(async ctx =>
                {
                    var key = BuildKey(jti);
                    var existing = await _cache.GetAsync(key, ctx.CancellationToken);
                    if (existing != null && existing.Length > 0)
                        return false;

                    await _cache.SetAsync(
                        key,
                        new byte[] { 1 },
                        new DistributedCacheEntryOptions
                        {
                            AbsoluteExpirationRelativeToNow = lifetime
                        },
                        ctx.CancellationToken);

                    return true;
                }, context);
            }
            finally
            {
                ResilienceContextPool.Shared.Return(context);
            }
        }

        private static string BuildKey(string jti)
        {
            var truncated = jti.Length > 256 ? jti.Substring(0, 256) : jti;
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(truncated));
            return KeyPrefix + Convert.ToHexString(hash);
        }
    }
}
