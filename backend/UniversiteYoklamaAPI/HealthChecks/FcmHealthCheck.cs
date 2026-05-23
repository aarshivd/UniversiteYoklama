using FirebaseAdmin;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace UniversiteYoklamaAPI.HealthChecks
{
    public class FcmHealthCheck : IHealthCheck
    {
        public Task<HealthCheckResult> CheckHealthAsync(
            HealthCheckContext context,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var instance = FirebaseApp.DefaultInstance;
                if (instance == null)
                {
                    return Task.FromResult(HealthCheckResult.Degraded(
                        "FCM yapılandırılmamış (push gönderimi yok)."));
                }
                return Task.FromResult(HealthCheckResult.Healthy(
                    $"FCM yapılandırılmış (project={instance.Name})."));
            }
            catch (Exception ex)
            {
                return Task.FromResult(HealthCheckResult.Degraded(
                    "FCM durumu kontrol edilemedi.", ex));
            }
        }
    }
}
