using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Services
{
    public class SystemTimeService : ISystemTimeService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<SystemTimeService> _logger;
        private TimeZoneInfo _timeZone;
        private string _timeZoneId;
        private string _ianaTimeZoneId = "Europe/Istanbul";
        private readonly object _lock = new();
        private const string DefaultTimeZoneId = "Turkey Standard Time";

        public SystemTimeService(IServiceScopeFactory scopeFactory, ILogger<SystemTimeService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
            _timeZoneId = DefaultTimeZoneId;
            _timeZone = TimeZoneInfo.FindSystemTimeZoneById(DefaultTimeZoneId);

            Task.Run(async () =>
            {
                try { await ReloadTimeZoneAsync(); }
                catch (Exception ex) { _logger.LogWarning(ex, "Startup timezone yÃ¼klemesi baÅŸarÄ±sÄ±z, default kullanÄ±lÄ±yor: {Default}", DefaultTimeZoneId); }
            });
        }

        public DateTime GetNow()
        {
            return TimeZoneInfo.ConvertTimeFromUtc(UniversiteYoklamaAPI.Helpers.TimeHelper.Now, _timeZone);
        }

        public DateTime ToLocalTime(DateTime utcTime)
        {
            var utc = DateTime.SpecifyKind(utcTime, DateTimeKind.Utc);
            return TimeZoneInfo.ConvertTimeFromUtc(utc, _timeZone);
        }

        public DateTime? ToLocalTime(DateTime? utcTime)
        {
            return utcTime.HasValue ? ToLocalTime(utcTime.Value) : null;
        }

        public DateTime ToUtcTime(DateTime localTime)
        {
            var unspec = DateTime.SpecifyKind(localTime, DateTimeKind.Unspecified);
            return TimeZoneInfo.ConvertTimeToUtc(unspec, _timeZone);
        }

        public DateTime? ToUtcTime(DateTime? localTime)
            => localTime.HasValue ? ToUtcTime(localTime.Value) : null;

        public TimeSpan GetUtcOffset()
        {
            return _timeZone.GetUtcOffset(UniversiteYoklamaAPI.Helpers.TimeHelper.Now);
        }

        public string GetTimeZoneId()
        {
            return _timeZoneId;
        }

        public string GetIanaTimeZoneId()
        {
            lock (_lock) { return _ianaTimeZoneId; }
        }

        public async Task ReloadTimeZoneAsync()
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            var setting = await context.SystemSettings
                .FirstOrDefaultAsync(s => s.SettingKey == "timezone");

            var newId = setting?.SettingValue ?? DefaultTimeZoneId;

            try
            {
                var newTz = TimeZoneInfo.FindSystemTimeZoneById(newId);
                lock (_lock)
                {
                    _timeZoneId = newId;
                    _timeZone = newTz;
                    _ianaTimeZoneId = TimeZoneInfo.TryConvertWindowsIdToIanaId(newId, out var ianaId)
                        ? ianaId
                        : newId;
                }
                _logger.LogInformation("Sistem zaman dilimi gÃ¼ncellendi: {TimeZone}", newId);
            }
            catch (TimeZoneNotFoundException)
            {
                _logger.LogError("GeÃ§ersiz zaman dilimi ID: {TimeZoneId}, default kullanÄ±lÄ±yor", newId);
                lock (_lock)
                {
                    _timeZoneId = DefaultTimeZoneId;
                    _timeZone = TimeZoneInfo.FindSystemTimeZoneById(DefaultTimeZoneId);
                    _ianaTimeZoneId = "Europe/Istanbul";
                }
            }
        }
    }
}
