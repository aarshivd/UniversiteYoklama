using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class PushDevicesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<PushDevicesController> _logger;

        public PushDevicesController(ApplicationDbContext context, ILogger<PushDevicesController> logger)
        {
            _context = context;
            _logger = logger;
        }

        [HttpPost("register")]
        public async Task<ActionResult<ApiResponseDto<object>>> Register([FromBody] PushRegisterDto dto)
        {
            if (!ModelState.IsValid || dto == null)
                return BadRequest(ApiResponseDto<object>.ErrorResult("GeÃ§ersiz istek"));

            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var existing = await _context.PushDevices
                .FirstOrDefaultAsync(p => p.UserId == userId.Value && p.Token == dto.Token);

            if (existing != null)
            {
                existing.Provider = dto.Provider;
                existing.Platform = dto.Platform;
                existing.DeviceName = dto.DeviceName;
                existing.Locale = dto.Locale;
                existing.LastSeenAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                existing.IsActive = true;
            }
            else
            {
                _context.PushDevices.Add(new PushDevice
                {
                    UserId = userId.Value,
                    Token = dto.Token,
                    Provider = dto.Provider,
                    Platform = dto.Platform,
                    DeviceName = dto.DeviceName,
                    Locale = dto.Locale,
                });
            }

            await _context.SaveChangesAsync();
            return Ok(ApiResponseDto<object>.SuccessResult(null!, "Push token kaydedildi"));
        }

        [HttpDelete("{token}")]
        public async Task<ActionResult<ApiResponseDto<object>>> Unregister(string token)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var device = await _context.PushDevices
                .FirstOrDefaultAsync(p => p.UserId == userId.Value && p.Token == token);
            if (device != null)
            {
                device.IsActive = false;
                await _context.SaveChangesAsync();
            }
            return Ok(ApiResponseDto<object>.SuccessResult(null!, "Push token pasifleÅŸtirildi"));
        }

        private int? GetCurrentUserId()
        {
            var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idClaim, out var id) ? id : null;
        }
    }

    public class PushRegisterDto
    {
        [Required]
        [StringLength(2048, MinimumLength = 16)]
        public string Token { get; set; } = string.Empty;

        [Required]
        [StringLength(16)]
        public string Provider { get; set; } = "fcm";

        [Required]
        [StringLength(16)]
        public string Platform { get; set; } = "android";

        [StringLength(200)]
        public string? DeviceName { get; set; }

        [StringLength(8)]
        public string? Locale { get; set; }
    }
}
