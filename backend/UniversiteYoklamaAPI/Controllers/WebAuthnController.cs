using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class WebAuthnController : ControllerBase
    {
        private readonly IWebAuthnService _webAuthnService;
        private readonly ILogger<WebAuthnController> _logger;

        public WebAuthnController(IWebAuthnService webAuthnService, ILogger<WebAuthnController> logger)
        {
            _webAuthnService = webAuthnService;
            _logger = logger;
        }

        [HttpPost("register/options")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnOptionsResponseDto>>> GetRegisterOptions(
            [FromBody] WebAuthnRegisterOptionsRequestDto request)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<WebAuthnOptionsResponseDto>.ErrorResult("Yetkilendirme hatası."));

                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var platform = PlatformDetector.DetectPlatform(Request);
                var result = await _webAuthnService.GetRegistrationOptionsAsync(
                    userId.Value, request.DeviceName, ipAddress, userAgent, platform);

                if (result.Success)
                    return Ok(ApiResponseDto<WebAuthnOptionsResponseDto>.SuccessResult(result, "Kayıt seçenekleri oluşturuldu."));

                return BadRequest(ApiResponseDto<WebAuthnOptionsResponseDto>.ErrorResult(result.Message ?? "İşlem başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting WebAuthn register options");
                return StatusCode(500, ApiResponseDto<WebAuthnOptionsResponseDto>.ErrorResult("Sunucu hatası."));
            }
        }

        [HttpPost("register/complete")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnResultDto>>> CompleteRegistration(
            [FromBody] WebAuthnRegisterCompleteDto request)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<WebAuthnResultDto>.ErrorResult("Yetkilendirme hatası."));

                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);
                var metadata = ExtractDeviceMetadata(Request);

                var platform = PlatformDetector.DetectPlatform(Request);
                var result = await _webAuthnService.CompleteRegistrationAsync(
                    userId.Value, request.AttestationResponseJson, request.DeviceName, ipAddress, userAgent, dpopThumbprint, platform, metadata);

                if (result.Success)
                    return Ok(ApiResponseDto<WebAuthnResultDto>.SuccessResult(result, result.Message ?? "Kayıt tamamlandı."));

                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult(result.Message ?? "Kayıt başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn registration");
                return StatusCode(500, ApiResponseDto<WebAuthnResultDto>.ErrorResult("Sunucu hatası."));
            }
        }

        [HttpPost("login/options")]
        [AllowAnonymous]
        public async Task<ActionResult<ApiResponseDto<WebAuthnOptionsResponseDto>>> GetLoginOptions(
            [FromBody] WebAuthnLoginOptionsRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<WebAuthnOptionsResponseDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var result = await _webAuthnService.GetLoginOptionsAsync(
                    request.Email, ipAddress, userAgent);

                if (result.Success)
                    return Ok(ApiResponseDto<WebAuthnOptionsResponseDto>.SuccessResult(result, "Doğrulama seçenekleri oluşturuldu."));

                return BadRequest(ApiResponseDto<WebAuthnOptionsResponseDto>.ErrorResult(result.Message ?? "İşlem başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting WebAuthn login options");
                return StatusCode(500, ApiResponseDto<WebAuthnOptionsResponseDto>.ErrorResult("Sunucu hatası."));
            }
        }

        [HttpPost("login/complete")]
        [AllowAnonymous]
        public async Task<ActionResult<ApiResponseDto<WebAuthnResultDto>>> CompleteLogin(
            [FromBody] WebAuthnLoginCompleteDto request)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var dpopThumbprint = ExtractDPoPThumbprint(Request);

                var result = await _webAuthnService.CompleteLoginAsync(
                    request.Email, request.AssertionResponseJson, ipAddress, userAgent, dpopThumbprint);

                if (result.Success)
                    return Ok(ApiResponseDto<WebAuthnResultDto>.SuccessResult(result, result.Message ?? "Giriş başarılı."));

                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult(result.Message ?? "Doğrulama başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn login");
                return StatusCode(500, ApiResponseDto<WebAuthnResultDto>.ErrorResult("Sunucu hatası."));
            }
        }

        [HttpGet("credentials")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnCredentialListDto>>> GetCredentials()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<WebAuthnCredentialListDto>.ErrorResult("Yetkilendirme hatası."));

                var result = await _webAuthnService.GetUserCredentialsAsync(userId.Value);
                return Ok(ApiResponseDto<WebAuthnCredentialListDto>.SuccessResult(result, "Credential listesi alındı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting WebAuthn credentials");
                return StatusCode(500, ApiResponseDto<WebAuthnCredentialListDto>.ErrorResult("Sunucu hatası."));
            }
        }

        [HttpDelete("credentials/{id}")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteCredential(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<bool>.ErrorResult("Yetkilendirme hatası."));

                var result = await _webAuthnService.DeleteCredentialAsync(id, userId.Value);

                if (result)
                    return Ok(ApiResponseDto<bool>.SuccessResult(true, "Credential silindi."));

                return NotFound(ApiResponseDto<bool>.ErrorResult("Credential bulunamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting WebAuthn credential {CredentialId}", id);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası."));
            }
        }

        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(userIdClaim, out var userId) ? userId : null;
        }

        private string? GetClientIpAddress()
        {
            return HttpContext.Connection.RemoteIpAddress?.ToString();
        }

        private static WebAuthnDeviceMetadata ExtractDeviceMetadata(HttpRequest request)
        {
            string? Read(string name)
            {
                var v = request.Headers[name].ToString();
                return string.IsNullOrWhiteSpace(v) ? null : v.Trim();
            }

            bool? hwBacked = null;
            var hwHeader = Read("X-Device-Hardware-Backed");
            if (!string.IsNullOrWhiteSpace(hwHeader) && bool.TryParse(hwHeader, out var hw))
            {
                hwBacked = hw;
            }

            return new WebAuthnDeviceMetadata(
                DeviceModel: Read("X-Device-Model"),
                OsVersion: Read("X-Device-OS"),
                Brand: Read("X-Device-Brand"),
                IsHardwareBacked: hwBacked,
                SecurityLevel: Read("X-Device-Security-Level"));
        }

        private static string? ExtractDPoPThumbprint(HttpRequest request)
        {
            var dpopHeader = request.Headers["DPoP"].ToString();
            if (string.IsNullOrEmpty(dpopHeader))
                return null;

            try
            {
                var handler = new JwtSecurityTokenHandler();
                if (!handler.CanReadToken(dpopHeader))
                    return null;

                var jwt = handler.ReadJwtToken(dpopHeader);
                if (!jwt.Header.TryGetValue("jwk", out var jwkObj) || jwkObj == null)
                    return null;

                var jwkJson = jwkObj is JsonElement je
                    ? je
                    : JsonDocument.Parse(JsonSerializer.Serialize(jwkObj)).RootElement;

                return DPoPJwkThumbprint.ComputeThumbprint(jwkJson);
            }
            catch
            {
                return null;
            }
        }
    }
}
