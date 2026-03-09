using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Jobs
{
    /// <summary>
    /// Her 5 dakikada bir calisir.
    /// EndTime gecmis ve hala IsActive=true olan yoklama oturumlarini otomatik olarak kapatir.
    /// Ogretmenin oturumu kapatmayi unutmasi durumunda ogrencilerin yanlis yoklama vermesini engeller.
    /// </summary>
    [DisallowConcurrentExecution]
    public class AutoCloseSessionsJob : IJob
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<AutoCloseSessionsJob> _logger;

        public AutoCloseSessionsJob(ApplicationDbContext context, ILogger<AutoCloseSessionsJob> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            var now = DateTime.UtcNow;

            var closedCount = await _context.AttendanceSessions
                .Where(s => s.IsActive && s.EndTime < now)
                .ExecuteUpdateAsync(
                    s => s.SetProperty(x => x.IsActive, false),
                    context.CancellationToken);

            if (closedCount > 0)
                _logger.LogInformation("AutoCloseSessionsJob: {Count} yoklama oturumu otomatik kapatildi", closedCount);
        }
    }
}
