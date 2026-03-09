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

        /// <summary>
        /// Tüm sistem ayarlarını getirir
        /// </summary>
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

        /// <summary>
        /// Tek bir ayarı getirir
        /// </summary>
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
                return NotFound(new ApiResponseDto<string> { Success = false, Message = "Ayar bulunamadı" });

            return Ok(new ApiResponseDto<string> { Success = true, Data = value });
        }

        /// <summary>
        /// Birden fazla ayarı günceller
        /// </summary>
        [HttpPut]
        public async Task<ActionResult<ApiResponseDto<object>>> UpdateSettings([FromBody] Dictionary<string, string> settings)
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Unauthorized(ApiResponseDto<object>.ErrorResult("Gecersiz kullanici kimlik bilgisi."));

            var now = DateTime.UtcNow;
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

            // Clear caches after update
            _cache.Remove("SystemSettings_All");
            foreach (var key in settings.Keys)
            {
                _cache.Remove($"SystemSettings_{key}");
            }

            // Timezone değiştiyse service'i güncelle
            if (timezoneChanged)
            {
                await _timeService.ReloadTimeZoneAsync();
            }

            return Ok(new ApiResponseDto<object> { Success = true, Message = "Ayarlar güncellendi" });
        }

        /// <summary>
        /// Mevcut sistem zaman dilimlerini listeler
        /// </summary>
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
