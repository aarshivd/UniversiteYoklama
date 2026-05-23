using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.HealthChecks
{
    public class ApplicationReadyCheck : IHealthCheck
    {
        private readonly ApplicationDbContext _context;

        public ApplicationReadyCheck(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<HealthCheckResult> CheckHealthAsync(
            HealthCheckContext context,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var pending = (await _context.Database.GetPendingMigrationsAsync(cancellationToken)).ToList();
                if (pending.Count > 0)
                {
                    return HealthCheckResult.Unhealthy(
                        $"Uygulama hazır değil: {pending.Count} bekleyen migration var.");
                }
                return HealthCheckResult.Healthy("Migration'lar uygulanmış, uygulama hazır.");
            }
            catch (Exception ex)
            {
                return HealthCheckResult.Unhealthy("Uygulama hazırlık kontrolü başarısız.", ex);
            }
        }
    }
}
