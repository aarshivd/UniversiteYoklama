using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "StudentOnly")]
    public class BackupCodesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IDeviceService _deviceService;
        private readonly ILogger<BackupCodesController> _logger;

        private const int CodeCount = 8;
        private const int CodeLength = 8;
        private const string CodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

        public BackupCodesController(
            ApplicationDbContext context,
            IDeviceService deviceService,
            ILogger<BackupCodesController> logger)
        {
            _context = context;
            _deviceService = deviceService;
            _logger = logger;
        }

        [HttpGet("status")]
        public async Task<ActionResult<ApiResponseDto<BackupCodeStatusDto>>> GetStatus()
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var totalActive = await _context.BackupCodes
                .CountAsync(b => b.UserId == userId.Value && b.UsedAt == null);
            var totalGenerated = await _context.BackupCodes
                .CountAsync(b => b.UserId == userId.Value);

            return Ok(ApiResponseDto<BackupCodeStatusDto>.SuccessResult(
                new BackupCodeStatusDto
                {
                    ActiveCount = totalActive,
                    TotalGenerated = totalGenerated,
                    HasCodes = totalActive > 0,
                },
                "Backup code durumu"));
        }

        [HttpPost("generate")]
        public async Task<ActionResult<ApiResponseDto<BackupCodeGenerateDto>>> Generate()
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var oldCodes = await _context.BackupCodes
                .Where(b => b.UserId == userId.Value)
                .ToListAsync();
            _context.BackupCodes.RemoveRange(oldCodes);

            var plainCodes = new List<string>();
            for (int i = 0; i < CodeCount; i++)
            {
                var code = GenerateCode();
                plainCodes.Add(code);

                _context.BackupCodes.Add(new BackupCode
                {
                    UserId = userId.Value,
                    CodeHash = BCrypt.Net.BCrypt.HashPassword(code),
                    CodePrefix = code.Substring(0, 4),
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                });
            }
            await _context.SaveChangesAsync();

            await _deviceService.LogAuditAsync(
                AuditActions.BackupCodesGenerated,
                userId.Value,
                System.Text.Json.JsonSerializer.Serialize(new { count = CodeCount }),
                Request.Headers["X-Forwarded-For"].FirstOrDefault() ?? HttpContext.Connection.RemoteIpAddress?.ToString(),
                Request.Headers["User-Agent"].ToString(),
                "/api/backupcodes/generate",
                isSuccess: true);

            return Ok(ApiResponseDto<BackupCodeGenerateDto>.SuccessResult(
                new BackupCodeGenerateDto
                {
                    Codes = plainCodes,
                    GeneratedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    Warning = "Bu kodlarÄ± gÃ¼venli bir yere kaydedin. Bir daha gÃ¶sterilmeyecek. " +
                              "Her kod tek kullanÄ±mlÄ±ktÄ±r. Cihaz kayÄ±p/deÄŸiÅŸim durumlarÄ±nda giriÅŸ iÃ§in kullanÄ±n."
                },
                $"{CodeCount} adet backup code Ã¼retildi"));
        }

        [HttpPost("verify")]
        public async Task<ActionResult<ApiResponseDto<BackupCodeVerifyResponseDto>>> Verify(
            [FromBody] BackupCodeVerifyDto dto)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            if (string.IsNullOrWhiteSpace(dto.Code) || dto.Code.Length != CodeLength)
            {
                return BadRequest(ApiResponseDto<BackupCodeVerifyResponseDto>.ErrorResult(
                    $"GeÃ§ersiz kod formatÄ± (beklenen: {CodeLength} karakter)"));
            }

            var normalizedCode = dto.Code.ToUpperInvariant().Trim();

            var activeCodes = await _context.BackupCodes
                .Where(b => b.UserId == userId.Value && b.UsedAt == null)
                .ToListAsync();

            BackupCode? match = null;
            foreach (var bc in activeCodes)
            {
                if (BCrypt.Net.BCrypt.Verify(normalizedCode, bc.CodeHash))
                {
                    match = bc;
                    break;
                }
            }

            if (match == null)
            {
                await _deviceService.LogAuditAsync(
                    AuditActions.BackupCodeInvalid,
                    userId.Value,
                    null,
                    Request.Headers["X-Forwarded-For"].FirstOrDefault() ?? HttpContext.Connection.RemoteIpAddress?.ToString(),
                    Request.Headers["User-Agent"].ToString(),
                    "/api/backupcodes/verify",
                    isSuccess: false,
                    errorMessage: "Backup code eÅŸleÅŸmedi");

                return BadRequest(ApiResponseDto<BackupCodeVerifyResponseDto>.ErrorResult(
                    "Backup code geÃ§ersiz veya zaten kullanÄ±lmÄ±ÅŸ"));
            }

            match.UsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            match.UsedFromIp = HttpContext.Connection.RemoteIpAddress?.ToString();
            await _context.SaveChangesAsync();

            await _deviceService.LogAuditAsync(
                AuditActions.BackupCodeUsed,
                userId.Value,
                System.Text.Json.JsonSerializer.Serialize(new { codeId = match.Id, prefix = match.CodePrefix }),
                Request.Headers["X-Forwarded-For"].FirstOrDefault() ?? HttpContext.Connection.RemoteIpAddress?.ToString(),
                Request.Headers["User-Agent"].ToString(),
                "/api/backupcodes/verify",
                isSuccess: true);

            var remaining = activeCodes.Count - 1;
            return Ok(ApiResponseDto<BackupCodeVerifyResponseDto>.SuccessResult(
                new BackupCodeVerifyResponseDto
                {
                    Verified = true,
                    RemainingCount = remaining,
                    LowWarning = remaining <= 2,
                },
                "Backup code doÄŸrulandÄ±"));
        }

        private static string GenerateCode()
        {
            var sb = new System.Text.StringBuilder(CodeLength);
            for (int i = 0; i < CodeLength; i++)
            {
                var idx = RandomNumberGenerator.GetInt32(CodeAlphabet.Length);
                sb.Append(CodeAlphabet[idx]);
            }
            return sb.ToString();
        }

        private int? GetCurrentUserId()
        {
            var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idClaim, out var id) ? id : null;
        }
    }

    public class BackupCodeStatusDto
    {
        public int ActiveCount { get; set; }
        public int TotalGenerated { get; set; }
        public bool HasCodes { get; set; }
    }

    public class BackupCodeGenerateDto
    {
        public List<string> Codes { get; set; } = new();
        public DateTime GeneratedAt { get; set; }
        public string Warning { get; set; } = string.Empty;
    }

    public class BackupCodeVerifyDto
    {
        public string Code { get; set; } = string.Empty;
    }

    public class BackupCodeVerifyResponseDto
    {
        public bool Verified { get; set; }
        public int RemainingCount { get; set; }
        public bool LowWarning { get; set; }
    }
}
