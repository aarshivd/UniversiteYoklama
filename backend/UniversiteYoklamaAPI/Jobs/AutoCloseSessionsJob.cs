using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Jobs
{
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
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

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
