using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IWebAuthnService _webAuthnService;
        private readonly ILogger<AuthController> _logger;
        private readonly IAttestationService _attestationService;
        private readonly IRefreshTokenService _refreshTokenService;
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _env;

        private const string RefreshCookieName = "rt";
        private const string RefreshCookiePath = "/api/auth";

        public AuthController(
            IAuthService authService,
            IWebAuthnService webAuthnService,
            IAttestationService attestationService,
            IRefreshTokenService refreshTokenService,
            ApplicationDbContext context,
            IWebHostEnvironment env,
            ILogger<AuthController> logger)
        {
            _authService = authService;
            _webAuthnService = webAuthnService;
            _attestationService = attestationService;
            _refreshTokenService = refreshTokenService;
            _context = context;
            _env = env;
            _logger = logger;
        }

        private void SetRefreshCookie(string token, DateTime expiresAt)
        {
            Response.Cookies.Append(RefreshCookieName, token, new CookieOptions
            {
                HttpOnly = true,
                Secure = !_env.IsDevelopment(),
                SameSite = SameSiteMode.Strict,
                Path = RefreshCookiePath,
                Expires = expiresAt,
            });
        }

        private void ClearRefreshCookie()
        {
            Response.Cookies.Delete(RefreshCookieName, new CookieOptions
            {
                Path = RefreshCookiePath,
                HttpOnly = true,
                Secure = !_env.IsDevelopment(),
                SameSite = SameSiteMode.Strict,
            });
        }

        private async Task IssueRefreshTokenIfPossibleAsync(int? userId, string? dpopThumbprint)
        {
            if (userId == null || userId <= 0 || string.IsNullOrEmpty(dpopThumbprint))
            {
                return;
            }
            try
            {
                var ip = GetClientIpAddress();
                var issued = await _refreshTokenService.IssueAsync(userId.Value, dpopThumbprint, ip);
                SetRefreshCookie(issued.Token, issued.ExpiresAt);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Refresh token issue failed for user {UserId}", userId);
            }
        }

        [HttpGet("attestation-challenge")]
        [Authorize(Policy = "DeviceBindingScope")]
        public ActionResult<ApiResponseDto<AttestationChallengeResponse>> GetAttestationChallenge()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdClaim, out var userId))
                return Unauthorized(ApiResponseDto<AttestationChallengeResponse>.ErrorResult("GeÃ§ersiz token."));

            var challenge = _attestationService.IssueChallenge(userId);
            return Ok(ApiResponseDto<AttestationChallengeResponse>.SuccessResult(
                new AttestationChallengeResponse { Challenge = challenge },
                "Attestation challenge Ã¼retildi (5 dk geÃ§erli)."));
        }

        [HttpPost("login")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseWithDeviceDto>>> Login([FromBody] LoginDto loginDto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult($"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);
                var clientPlatform = Request.Headers["X-Client-Platform"].FirstOrDefault();
                if (string.IsNullOrEmpty(clientPlatform))
                {
                    var xPlatform = Request.Headers["X-Platform"].FirstOrDefault();
                    if (string.Equals(xPlatform, "Mobile", StringComparison.OrdinalIgnoreCase))
                        clientPlatform = "android";
                }

                var result = await _authService.LoginAsync(loginDto, ipAddress, userAgent, dpopThumbprint, clientPlatform);

                if (result.Success)
                {
                    if (!string.IsNullOrEmpty(result.Token))
                    {
                        await IssueRefreshTokenIfPossibleAsync(result.User?.Id, dpopThumbprint);
                    }
                    return Ok(ApiResponseDto<AuthResponseWithDeviceDto>.SuccessResult(result, result.Message ?? "GiriÅŸ baÅŸarÄ±lÄ±."));
                }

                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult(result.Message ?? "GiriÅŸ baÅŸarÄ±sÄ±z.", result, null));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login error");
                return StatusCode(500, ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("login-with-backup-code")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseWithDeviceDto>>> LoginWithBackupCode([FromBody] BackupCodeLoginDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult($"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);

                var result = await _authService.LoginWithBackupCodeAsync(dto, ipAddress, userAgent, dpopThumbprint);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseWithDeviceDto>.SuccessResult(result, result.Message ?? "Yedek kod doÄŸrulandÄ±."));
                }

                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult(result.Message ?? "Yedek kod ile giriÅŸ baÅŸarÄ±sÄ±z.", result, null));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Backup code login error");
                return StatusCode(500, ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("verify-webauthn")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnResultDto>>> VerifyWebAuthn([FromBody] VerifyWebAuthnDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult($"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);

                var result = await _webAuthnService.CompleteLoginAsync(
                    dto.Email, dto.AssertionResponseJson, ipAddress, userAgent, dpopThumbprint);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<WebAuthnResultDto>.SuccessResult(result, result.Message ?? "DoÄŸrulama baÅŸarÄ±lÄ±."));
                }

                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult(result.Message ?? "DoÄŸrulama baÅŸarÄ±sÄ±z."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyWebAuthn error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<WebAuthnResultDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("bind-device")]
        [Authorize(Policy = "DeviceBindingScope")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> BindDevice([FromBody] BindDeviceDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult($"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
                {
                    return Unauthorized(ApiResponseDto<AuthResponseDto>.ErrorResult("GeÃ§ersiz token"));
                }

                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);
                if (string.IsNullOrEmpty(dpopThumbprint))
                {
                    if (!string.IsNullOrEmpty(dto.DPoPKeyThumbprint))
                    {
                        _logger.LogWarning(
                            "DEPRECATED: Client supplied DPoPKeyThumbprint in body (UserId={UserId}). " +
                            "Header-only enforcement will start 2026-06-01. Client must send DPoP header.",
                            userId);
                        dpopThumbprint = dto.DPoPKeyThumbprint;
                    }
                }

                string? attestedSecurityLevel = null;
                if (!string.IsNullOrEmpty(dto.AttestationPayload) && !string.IsNullOrEmpty(dto.AttestationChallenge))
                {
                    if (!_attestationService.TryConsumeChallenge(userId, dto.AttestationChallenge))
                    {
                        return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                            "Attestation challenge geÃ§ersiz veya sÃ¼resi dolmuÅŸ â€” yeni challenge alÄ±n."));
                    }

                    var challengeBytes = Base64UrlDecode(dto.AttestationChallenge);
                    var attestResult = dto.AttestationFormat switch
                    {
                        "android-x509" => await _attestationService.ValidateAndroidAsync(
                            dto.AttestationPayload, challengeBytes),
                        "ios-appattest" => await _attestationService.ValidateIosAsync(
                            dto.AttestationPayload, dto.AttestationKeyId ?? "", challengeBytes),
                        _ => AttestationValidationResult.Fail($"Bilinmeyen format: {dto.AttestationFormat}"),
                    };

                    if (!attestResult.IsValid)
                    {
                        _logger.LogWarning("Attestation reddedildi user {UserId}: {Error}", userId, attestResult.Error);
                        return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                            $"Cihaz attestasyonu baÅŸarÄ±sÄ±z: {attestResult.Error}"));
                    }
                    attestedSecurityLevel = attestResult.SecurityLevel;
                }

                var effectiveSecurityLevel = attestedSecurityLevel ?? dto.SecurityLevel;

                var result = await _authService.CompleteDeviceBindingAsync(
                    userId, dto.Fingerprint, dto.DeviceName,
                    userAgent, ipAddress, dpopThumbprint, dto.IsHardwareBacked, effectiveSecurityLevel,
                    dto.DeviceModel, dto.OsVersion, dto.Brand);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseDto>.SuccessResult(result, result.Message ?? "Cihaz kaydedildi."));
                }

                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                    result.Message ?? "Cihaz kaydÄ± baÅŸarÄ±sÄ±z.", result, null));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "BindDevice error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("register-device")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnResultDto>>> RegisterDevice([FromBody] RegisterDeviceDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult($"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);
                var metadata = ExtractDeviceMetadata(Request);

                var platform = PlatformDetector.DetectPlatform(Request);
                var result = await _webAuthnService.CompleteRegistrationFromLoginAsync(
                    dto.Email, dto.AttestationResponseJson, dto.DeviceName,
                    ipAddress, userAgent, dpopThumbprint, platform, metadata);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<WebAuthnResultDto>.SuccessResult(result, result.Message ?? "Cihaz kaydedildi."));
                }

                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult(result.Message ?? "Cihaz kaydÄ± baÅŸarÄ±sÄ±z."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "RegisterDevice error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<WebAuthnResultDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("register/check-availability")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> CheckRegistrationAvailability([FromBody] RegisterCheckAvailabilityDto dto)
        {
            try
            {
                var result = await _authService.CheckRegistrationAvailabilityAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, result.Message ?? "Bilgiler kullanÄ±labilir."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kontrol baÅŸarÄ±sÄ±z."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "CheckRegistrationAvailability error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("register/send-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> SendRegistrationCode([FromBody] SendVerificationCodeDto dto)
        {
            try
            {
                var result = await _authService.SendRegistrationCodeAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, "DoÄŸrulama kodu gÃ¶nderildi."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gÃ¶nderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SendRegistrationCode error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("register/verify")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> VerifyEmailAndRegister([FromBody] VerifyEmailAndRegisterDto dto)
        {
            try
            {
                var result = await _authService.VerifyEmailAndRegisterAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseDto>.SuccessResult(result, "KayÄ±t baÅŸarÄ±yla tamamlandÄ±."));
                }

                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(result.Message ?? "DoÄŸrulama baÅŸarÄ±sÄ±z."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyEmailAndRegister error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("password/forgot")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> ForgotPassword([FromBody] ForgotPasswordRequestDto dto)
        {
            try
            {
                var result = await _authService.SendPasswordResetCodeAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, "Åifre sÄ±fÄ±rlama kodu gÃ¶nderildi."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gÃ¶nderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ForgotPassword error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("password/verify-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> VerifyResetCode([FromBody] VerifyResetCodeDto dto)
        {
            try
            {
                var result = await _authService.VerifyResetCodeAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, "Kod doÄŸrulandÄ±."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod doÄŸrulanamadÄ±."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyResetCode error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("password/reset")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> ResetPassword([FromBody] SetNewPasswordDto dto)
        {
            try
            {
                var result = await _authService.SetNewPasswordAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseDto>.SuccessResult(result, "Åifre baÅŸarÄ±yla gÃ¼ncellendi."));
                }

                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(result.Message ?? "Åifre gÃ¼ncellenemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ResetPassword error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [Authorize]
        [HttpPost("change-password")]
        public async Task<ActionResult<ApiResponseDto<object>>> ChangePassword([FromBody] ChangePasswordDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<object>.ErrorResult(string.Join("; ", errors)));
            }

            try
            {
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? User.FindFirst("sub")?.Value;
                if (!int.TryParse(userIdClaim, out var userId))
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("GeÃ§ersiz token."));

                var result = await _authService.ChangePasswordAsync(userId, dto);
                if (!result.Success)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(result.Message ?? "Åifre deÄŸiÅŸtirilemedi."));

                return Ok(ApiResponseDto<object>.SuccessResult(null, result.Message ?? "Åifre baÅŸarÄ±yla deÄŸiÅŸtirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ChangePassword error for user");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [Authorize]
        [HttpPost("logout")]
        public async Task<ActionResult<ApiResponseDto<object>>> Logout(
            [FromServices] IDeviceService deviceService,
            [FromQuery] string mode = "keep")
        {
            try
            {
                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!int.TryParse(userIdClaim, out var userId))
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("GeÃ§ersiz token."));

                var isForget = string.Equals(mode, "forget", StringComparison.OrdinalIgnoreCase);
                int deactivatedCount = 0;

                if (isForget)
                {
                    var dpopHeader = Request.Headers["DPoP"].ToString();
                    var dpopThumbprint = DPoPThumbprintParser.ExtractThumbprintFromProof(dpopHeader);
                    if (!string.IsNullOrEmpty(dpopThumbprint))
                    {
                        deactivatedCount = await deviceService.DeactivateByDPoPThumbprintAsync(
                            userId, dpopThumbprint, "user_logout_forget");
                    }
                }

                await deviceService.IncrementTokenVersionAsync(userId);
                await _refreshTokenService.RevokeAllForUserAsync(userId, isForget ? "user_logout_forget" : "user_logout");
                ClearRefreshCookie();

                await deviceService.LogAuditAsync(
                    AuditActions.LogoutSuccess,
                    userId,
                    System.Text.Json.JsonSerializer.Serialize(new { mode, deactivatedCount }),
                    GetClientIpAddress(),
                    Request.Headers["User-Agent"].ToString(),
                    "/api/auth/logout",
                    true);

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { mode, deactivatedCount },
                    isForget ? "Oturum kapatÄ±ldÄ± ve cihaz unutuldu." : "Oturum baÅŸarÄ±yla sonlandÄ±rÄ±ldÄ±."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Logout error");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("refresh")]
        [AllowAnonymous]
        public async Task<ActionResult<ApiResponseDto<TokenRefreshResponseDto>>> Refresh()
        {
            try
            {
                if (!Request.Cookies.TryGetValue(RefreshCookieName, out var rt) || string.IsNullOrEmpty(rt))
                {
                    return Unauthorized(ApiResponseDto<TokenRefreshResponseDto>.ErrorResult("Refresh token bulunamadÄ±."));
                }

                var dpopHeader = Request.Headers["DPoP"].ToString();
                var dpopThumbprint = DPoPThumbprintParser.ExtractThumbprintFromProof(dpopHeader);
                if (string.IsNullOrEmpty(dpopThumbprint))
                {
                    return Unauthorized(ApiResponseDto<TokenRefreshResponseDto>.ErrorResult(
                        "DPoP proof zorunlu â€” refresh token sender-constrained."));
                }

                var ip = GetClientIpAddress();
                var result = await _refreshTokenService.ValidateAndRotateAsync(rt, dpopThumbprint, ip);

                if (!result.IsValid || result.User == null || result.NewToken == null || result.NewExpiresAt == null)
                {
                    ClearRefreshCookie();
                    return Unauthorized(ApiResponseDto<TokenRefreshResponseDto>.ErrorResult(
                        result.Error ?? "Refresh token reddedildi."));
                }

                var newAccessToken = _authService.GenerateAccessTokenForUser(result.User, dpopThumbprint);
                SetRefreshCookie(result.NewToken, result.NewExpiresAt.Value);

                return Ok(ApiResponseDto<TokenRefreshResponseDto>.SuccessResult(
                    new TokenRefreshResponseDto
                    {
                        AccessToken = newAccessToken,
                        ExpiresIn = 900,
                    },
                    "Token yenilendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Refresh token error");
                return StatusCode(500, ApiResponseDto<TokenRefreshResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        #region Device Change Request (Unauthenticated)

        [HttpPost("device-change/send-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> SendDeviceChangeCode(
            [FromBody] DeviceChangeSendCodeDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(
                    $"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var result = await _authService.SendDeviceChangeCodeAsync(dto);

                if (result.Success)
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, result.Message ?? "Kod gÃ¶nderildi."));

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gÃ¶nderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SendDeviceChangeCode error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("device-change/verify-code")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeVerifyResponseDto>>> VerifyDeviceChangeCode(
            [FromBody] DeviceChangeVerifyCodeDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult(
                    $"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var result = await _authService.VerifyDeviceChangeCodeAsync(dto);

                if (result.Success)
                    return Ok(ApiResponseDto<DeviceChangeVerifyResponseDto>.SuccessResult(result, result.Message ?? "Kod doÄŸrulandÄ±."));

                return BadRequest(ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult(result.Message ?? "Kod doÄŸrulanamadÄ±."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyDeviceChangeCode error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("device-change/submit")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeSubmitResponseDto>>> SubmitDeviceChangeRequest(
            [FromForm] DeviceChangeSubmitDto dto,
            IFormFile? document)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                    $"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                string? documentPath = null;

                if (document != null && document.Length > 0)
                {
                    if (document.Length > 10 * 1024 * 1024)
                    {
                        return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                            "Dosya boyutu en fazla 10 MB olabilir."));
                    }

                    var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx" };
                    var ext = Path.GetExtension(document.FileName).ToLowerInvariant();
                    if (!allowedExtensions.Contains(ext))
                    {
                        return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                            "Desteklenmeyen dosya formatÄ±. Ä°zin verilen: JPG, PNG, PDF, DOC, DOCX"));
                    }

                    if (!ValidateFileSignature(document, ext))
                    {
                        return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                            "Dosya iÃ§eriÄŸi uzantÄ±sÄ±yla uyuÅŸmuyor. GeÃ§ersiz dosya."));
                    }

                    var uploadsDir = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "DeviceChangeDocuments");
                    Directory.CreateDirectory(uploadsDir);

                    var fileName = $"{Guid.NewGuid()}{ext}";
                    var filePath = Path.Combine(uploadsDir, fileName);

                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await document.CopyToAsync(stream);
                    }

                    documentPath = $"Uploads/DeviceChangeDocuments/{fileName}";
                }

                var result = await _authService.SubmitDeviceChangeRequestAsync(
                    dto.Email, dto.VerifiedToken, dto.Reason, documentPath);

                if (result.Success && result.RequestId.HasValue && document != null && document.Length > 0)
                {
                    try
                    {
                        var savedFilePath = Path.Combine(Directory.GetCurrentDirectory(), documentPath!);
                        byte[] fileBytes = await System.IO.File.ReadAllBytesAsync(savedFilePath);

                        var ext = Path.GetExtension(document.FileName).ToLowerInvariant();
                        var contentTypeMap = new Dictionary<string, string>
                        {
                            { ".pdf", "application/pdf" },
                            { ".jpg", "image/jpeg" },
                            { ".jpeg", "image/jpeg" },
                            { ".png", "image/png" },
                            { ".doc", "application/msword" },
                            { ".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
                        };
                        var ct = contentTypeMap.GetValueOrDefault(ext, "application/octet-stream");

                        _context.DeviceChangeRequestFiles.Add(new DeviceChangeRequestFile
                        {
                            DeviceChangeRequestId = result.RequestId.Value,
                            FileContent = fileBytes,
                            ContentType = ct,
                            OriginalFileName = document.FileName,
                            FileSize = document.Length,
                            UploadedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                        });
                        await _context.SaveChangesAsync();
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex, "DB blob save failed for device-change request {RequestId}; filesystem path is still saved.", result.RequestId.Value);
                    }
                }

                if (result.Success)
                    return Ok(ApiResponseDto<DeviceChangeSubmitResponseDto>.SuccessResult(result, result.Message ?? "Talep oluÅŸturuldu."));

                return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(result.Message ?? "Talep oluÅŸturulamadÄ±."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SubmitDeviceChangeRequest error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        #endregion

        #region Deprecated Endpoints

        [HttpPost("register")]
        [Obsolete("Bu endpoint artÄ±k kullanÄ±lmÄ±yor. LÃ¼tfen /register/send-code ve /register/verify endpoint'lerini kullanÄ±n.")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> Register([FromBody] RegisterDto registerDto)
        {
            return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                "Bu kayÄ±t yÃ¶ntemi artÄ±k kullanÄ±lmÄ±yor. LÃ¼tfen email doÄŸrulamalÄ± kayÄ±t sistemini kullanÄ±n."));
        }

        [HttpPost("forgot-password")]
        [Obsolete("Bu endpoint artÄ±k kullanÄ±lmÄ±yor. LÃ¼tfen /password/forgot endpoint'ini kullanÄ±n.")]
        public async Task<ActionResult<ApiResponseDto<ForgotPasswordResponseDto>>> OldForgotPassword([FromBody] ForgotPasswordDto forgotPasswordDto)
        {
            return BadRequest(ApiResponseDto<ForgotPasswordResponseDto>.ErrorResult(
                "Bu ÅŸifre sÄ±fÄ±rlama yÃ¶ntemi artÄ±k kullanÄ±lmÄ±yor. LÃ¼tfen yeni sistemi kullanÄ±n."));
        }

        [HttpPost("reset-password")]
        [Obsolete("Bu endpoint artÄ±k kullanÄ±lmÄ±yor. LÃ¼tfen /password/reset endpoint'ini kullanÄ±n.")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> OldResetPassword([FromBody] ResetPasswordDto resetPasswordDto)
        {
            return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                "Bu ÅŸifre sÄ±fÄ±rlama yÃ¶ntemi artÄ±k kullanÄ±lmÄ±yor. LÃ¼tfen yeni sistemi kullanÄ±n."));
        }

        #endregion

        #region Helper Methods

        private static readonly Dictionary<string, byte[]> _mimeSignatures = new()
        {
            { ".pdf",  new byte[] { 0x25, 0x50, 0x44, 0x46 } },
            { ".jpg",  new byte[] { 0xFF, 0xD8, 0xFF } },
            { ".jpeg", new byte[] { 0xFF, 0xD8, 0xFF } },
            { ".png",  new byte[] { 0x89, 0x50, 0x4E, 0x47 } },
            { ".doc",  new byte[] { 0xD0, 0xCF, 0x11, 0xE0 } },
            { ".docx", new byte[] { 0x50, 0x4B, 0x03, 0x04 } },
        };

        private static bool ValidateFileSignature(IFormFile file, string extension)
        {
            if (!_mimeSignatures.TryGetValue(extension, out var expected)) return false;
            using var reader = new BinaryReader(file.OpenReadStream());
            var header = reader.ReadBytes(expected.Length);
            return header.SequenceEqual(expected);
        }

        private string? GetClientIpAddress()
        {
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',').FirstOrDefault()?.Trim();
            }

            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return HttpContext.Connection.RemoteIpAddress?.ToString();
        }

        private static byte[] Base64UrlDecode(string s)
        {
            var padded = s.Replace('-', '+').Replace('_', '/');
            switch (padded.Length % 4)
            {
                case 2: padded += "=="; break;
                case 3: padded += "="; break;
            }
            return Convert.FromBase64String(padded);
        }

        private string? ExtractDPoPThumbprint(HttpRequest request)
        {
            var dpopHeader = request.Headers["DPoP"].ToString();
            if (string.IsNullOrEmpty(dpopHeader))
            {
                _logger.LogDebug("DPoP header eksik (path: {Path})", request.Path);
                return null;
            }

            try
            {
                var parts = dpopHeader.Split('.');
                if (parts.Length < 2)
                {
                    _logger.LogWarning("DPoP header malformed (parts<2) â€” path: {Path}", request.Path);
                    return null;
                }
                var padded = parts[0].Replace('-', '+').Replace('_', '/');
                padded = padded.PadRight(padded.Length + (4 - padded.Length % 4) % 4, '=');
                var headerJson = System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(padded));
                using var doc = JsonDocument.Parse(headerJson);
                if (!doc.RootElement.TryGetProperty("jwk", out var jwk))
                {
                    _logger.LogWarning("DPoP header JSON'da 'jwk' alanÄ± yok â€” path: {Path}, headerJson: {Json}",
                        request.Path, headerJson);
                    return null;
                }
                return DPoPJwkThumbprint.ComputeThumbprint(jwk);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "DPoP header parse exception â€” path: {Path}", request.Path);
                return null;
            }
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

        #endregion
    }
}
