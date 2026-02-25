using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// WebAuthn/FIDO2 Controller
    /// Hardware-backed biyometrik cihaz kaydı ve doğrulama
    /// </summary>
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

        // ─────────────────────────────────────────────────────────────────────────
        // REGISTRATION - Step 1: Get options (Authenticated - Student only)
        // POST /api/webauthn/register/options
        // ─────────────────────────────────────────────────────────────────────────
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

                var result = await _webAuthnService.GetRegistrationOptionsAsync(
                    userId.Value, request.DeviceName, ipAddress, userAgent);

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

        // ─────────────────────────────────────────────────────────────────────────
        // REGISTRATION - Step 2: Complete (Authenticated - Student only)
        // POST /api/webauthn/register/complete
        // ─────────────────────────────────────────────────────────────────────────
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

                var result = await _webAuthnService.CompleteRegistrationAsync(
                    userId.Value, request.AttestationResponseJson, request.DeviceName, ipAddress, userAgent, dpopThumbprint);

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

        // ─────────────────────────────────────────────────────────────────────────
        // AUTHENTICATION - Step 1: Get options (Anonymous)
        // POST /api/webauthn/login/options
        // ─────────────────────────────────────────────────────────────────────────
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

        // ─────────────────────────────────────────────────────────────────────────
        // AUTHENTICATION - Step 2: Complete (Anonymous)
        // POST /api/webauthn/login/complete
        // ─────────────────────────────────────────────────────────────────────────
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

                // DPoP thumbprint çıkar (varsa)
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

        // ─────────────────────────────────────────────────────────────────────────
        // CREDENTIALS - List (Authenticated - Student only)
        // GET /api/webauthn/credentials
        // ─────────────────────────────────────────────────────────────────────────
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

        // ─────────────────────────────────────────────────────────────────────────
        // CREDENTIALS - Delete (Authenticated - Student only)
        // DELETE /api/webauthn/credentials/{id}
        // ─────────────────────────────────────────────────────────────────────────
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

        // ─────────────────────────────────────────────────────────────────────────
        // HELPER METHODS
        // ─────────────────────────────────────────────────────────────────────────
        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(userIdClaim, out var userId) ? userId : null;
        }

        private string? GetClientIpAddress()
        {
            return HttpContext.Connection.RemoteIpAddress?.ToString();
        }

        /// <summary>
        /// DPoP header'dan JWK thumbprint çıkarır.
        /// </summary>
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
