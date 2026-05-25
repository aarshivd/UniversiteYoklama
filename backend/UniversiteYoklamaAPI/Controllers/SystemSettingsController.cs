using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;
using System.Security.Claims;
using Microsoft.Extensions.Caching.Memory;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/system-settings")]
    [Authorize(Policy = "AlfaAdminOnly")]
    public class SystemSettingsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ISystemTimeService _timeService;
        private readonly IMemoryCache _cache;

        public SystemSettingsController(ApplicationDbContext context, ISystemTimeService timeService, IMemoryCache cache)
        {
            _context = context;
            _timeService = timeService;
            _cache = cache;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<Dictionary<string, string>>>> GetAll()
        {
            var settings = await _cache.GetOrCreateAsync("SystemSettings_All", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                return await _context.SystemSettings
                    .ToDictionaryAsync(s => s.SettingKey, s => s.SettingValue);
            });

            return Ok(new ApiResponseDto<Dictionary<string, string>>
            {
                Success = true,
                Data = settings
            });
        }

        [HttpGet("{key}")]
        public async Task<ActionResult<ApiResponseDto<string>>> GetByKey(string key)
        {
            var value = await _cache.GetOrCreateAsync($"SystemSettings_{key}", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                var setting = await _context.SystemSettings
                    .FirstOrDefaultAsync(s => s.SettingKey == key);
                return setting?.SettingValue;
            });

            if (value == null)
                return NotFound(new ApiResponseDto<string> { Success = false, Message = "Ayar bulunamadÄ±" });

            return Ok(new ApiResponseDto<string> { Success = true, Data = value });
        }

        [HttpPut]
        public async Task<ActionResult<ApiResponseDto<object>>> UpdateSettings([FromBody] Dictionary<string, string> settings)
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Unauthorized(ApiResponseDto<object>.ErrorResult("Gecersiz kullanici kimlik bilgisi."));

            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            var timezoneChanged = false;

            foreach (var (key, value) in settings)
            {
                var existing = await _context.SystemSettings
                    .FirstOrDefaultAsync(s => s.SettingKey == key);

                if (existing != null)
                {
                    existing.SettingValue = value;
                    existing.UpdatedDate = now;
                    existing.UpdatedBy = userId;
                }
                else
                {
                    _context.SystemSettings.Add(new SystemSetting
                    {
                        SettingKey = key,
                        SettingValue = value,
                        UpdatedDate = now,
                        UpdatedBy = userId
                    });
                }

                if (key == "timezone") timezoneChanged = true;
            }

            await _context.SaveChangesAsync();

            _cache.Remove("SystemSettings_All");
            _cache.Remove("SystemSettings_PublicFlags");
            foreach (var key in settings.Keys)
            {
                _cache.Remove($"SystemSettings_{key}");
            }

            if (timezoneChanged)
            {
                await _timeService.ReloadTimeZoneAsync();
            }

            return Ok(new ApiResponseDto<object> { Success = true, Message = "Ayarlar gÃ¼ncellendi" });
        }

        [HttpGet("current-timezone")]
        [AllowAnonymous]
        [Microsoft.AspNetCore.OutputCaching.OutputCache(PolicyName = "Public1Hour")]
        public ActionResult<ApiResponseDto<object>> GetCurrentTimezone()
        {
            var offset = _timeService.GetUtcOffset();
            var h = Math.Abs((int)offset.TotalHours);
            var m = Math.Abs(offset.Minutes);
            var sign = offset.TotalHours >= 0 ? "+" : "-";
            var offsetString = $"{sign}{h:D2}:{m:D2}";

            return Ok(new ApiResponseDto<object>
            {
                Success = true,
                Data = new
                {
                    ianaId = _timeService.GetIanaTimeZoneId(),
                    windowsId = _timeService.GetTimeZoneId(),
                    offsetHours = offset.TotalHours,
                    offsetString
                }
            });
        }

        [HttpGet("public-flags")]
        [AllowAnonymous]
        [Microsoft.AspNetCore.OutputCaching.OutputCache(PolicyName = "Public5Min")]
        public async Task<ActionResult<ApiResponseDto<Dictionary<string, bool>>>> GetPublicFlags()
        {
            var flags = await _cache.GetOrCreateAsync("SystemSettings_PublicFlags", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(2);
                var dict = new Dictionary<string, bool>();
                var publicKeys = new[] { "feature.blockAttendance.enabled" };
                var rows = await _context.SystemSettings
                    .Where(s => publicKeys.Contains(s.SettingKey))
                    .ToListAsync();
                foreach (var key in publicKeys)
                {
                    var row = rows.FirstOrDefault(r => r.SettingKey == key);
                    dict[key] = row != null && string.Equals(row.SettingValue, "true", StringComparison.OrdinalIgnoreCase);
                }
                return dict;
            });

            return Ok(new ApiResponseDto<Dictionary<string, bool>>
            {
                Success = true,
                Data = flags
            });
        }

        /// <summary>
        /// T+4.14: Mobile uygulamalar iÃ§in minimum desteklenen build version'Ä±.
        /// Eski client'lar bu endpoint'i okuyup kendilerini block edebilir (force-update).
        /// DeÄŸerler appsettings'ten okunur (Mobile:MinSupportedAndroidBuild, Mobile:MinSupportedIosBuild).
        /// Yoksa 0 dÃ¶ner â€” gate disabled anlamÄ±na gelir.
        /// </summary>
        [HttpGet("min-supported-version")]
        [AllowAnonymous]
        public ActionResult<ApiResponseDto<object>> GetMinSupportedVersion(
            [FromServices] IConfiguration configuration)
        {
            var minAndroid = configuration.GetValue<int>("Mobile:MinSupportedAndroidBuild", 0);
            var minIos = configuration.GetValue<int>("Mobile:MinSupportedIosBuild", 0);
            return Ok(new ApiResponseDto<object>
            {
                Success = true,
                Data = new
                {
                    minSupportedAndroidBuild = minAndroid,
                    minSupportedIosBuild = minIos,
                },
            });
        }

        [HttpGet("timezones")]
        [AllowAnonymous]
        public ActionResult<ApiResponseDto<List<object>>> GetTimezones()
        {
            var timezones = TimeZoneInfo.GetSystemTimeZones()
                .Select(tz => new
                {
                    id = tz.Id,
                    displayName = tz.DisplayName,
                    offset = tz.BaseUtcOffset.ToString(@"hh\:mm"),
                    offsetHours = tz.BaseUtcOffset.TotalHours
                })
                .OrderBy(tz => tz.offsetHours)
                .ToList<object>();

            return Ok(new ApiResponseDto<List<object>> { Success = true, Data = timezones });
        }
    }
}
