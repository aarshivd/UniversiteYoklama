using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.HealthChecks
{
    public class DatabaseHealthCheck : IHealthCheck
    {
        private readonly ApplicationDbContext _context;

        public DatabaseHealthCheck(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<HealthCheckResult> CheckHealthAsync(
            HealthCheckContext context,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var canConnect = await _context.Database.CanConnectAsync(cancellationToken);
                if (!canConnect)
                {
                    return HealthCheckResult.Unhealthy("Veritabanına bağlanılamadı.");
                }
                return HealthCheckResult.Healthy("Veritabanı erişilebilir.");
            }
            catch (Exception ex)
            {
                return HealthCheckResult.Unhealthy("Veritabanı kontrolü başarısız.", ex);
            }
        }
    }
}
