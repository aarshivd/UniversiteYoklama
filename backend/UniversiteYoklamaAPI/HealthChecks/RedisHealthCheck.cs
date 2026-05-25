using System.Text;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace UniversiteYoklamaAPI.HealthChecks
{
    public class RedisHealthCheck : IHealthCheck
    {
        private readonly IDistributedCache _cache;
        private readonly IConfiguration _config;
        private const string ProbeKey = "health:redis:probe";

        public RedisHealthCheck(IDistributedCache cache, IConfiguration config)
        {
            _cache = cache;
            _config = config;
        }

        public async Task<HealthCheckResult> CheckHealthAsync(
            HealthCheckContext context,
            CancellationToken cancellationToken = default)
        {
            var redisConfigured = !string.IsNullOrWhiteSpace(
                Environment.GetEnvironmentVariable("REDIS_CONNECTION_STRING")
                ?? _config["Redis:ConnectionString"]);

            try
            {
                var stamp = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.Ticks.ToString();
                await _cache.SetStringAsync(ProbeKey, stamp,
                    new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(30) },
                    cancellationToken);
                var roundtrip = await _cache.GetStringAsync(ProbeKey, cancellationToken);

                if (roundtrip != stamp)
                {
                    return redisConfigured
                        ? HealthCheckResult.Unhealthy("Redis roundtrip beklenen deÄŸeri dÃ¶ndÃ¼rmedi.")
                        : HealthCheckResult.Degraded("In-memory cache (Redis yapÄ±landÄ±rÄ±lmamÄ±ÅŸ).");
                }

                return redisConfigured
                    ? HealthCheckResult.Healthy("Redis eriÅŸilebilir.")
                    : HealthCheckResult.Healthy("In-memory cache aktif (single-instance).");
            }
            catch (Exception ex)
            {
                return redisConfigured
                    ? HealthCheckResult.Unhealthy("Redis baÄŸlantÄ±sÄ± baÅŸarÄ±sÄ±z.", ex)
                    : HealthCheckResult.Degraded($"Distributed cache eriÅŸilemedi: {ex.Message}");
            }
        }
    }
}
