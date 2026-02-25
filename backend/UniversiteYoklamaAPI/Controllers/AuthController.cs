using System.IdentityModel.Tokens.Jwt;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.DTOs;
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

        public AuthController(
            IAuthService authService,
            IWebAuthnService webAuthnService,
            ILogger<AuthController> logger)
        {
            _authService = authService;
            _webAuthnService = webAuthnService;
            _logger = logger;
        }

        /// <summary>
        /// Zero Trust Login:
        /// Öğrenciler → şifre doğrulandıktan sonra WebAuthn assertion/registration options döner
        /// Öğretmen/Admin → doğrudan JWT döner
        /// </summary>
        [HttpPost("login")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseWithDeviceDto>>> Login([FromBody] LoginDto loginDto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();
                var dpopThumbprint = ExtractDPoPThumbprint(Request);

                var result = await _authService.LoginAsync(loginDto, ipAddress, userAgent, dpopThumbprint);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseWithDeviceDto>.SuccessResult(result, result.Message ?? "Giriş başarılı."));
                }

                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult(result.Message ?? "Giriş başarısız.", result, null));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login error");
                return StatusCode(500, ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// WebAuthn assertion doğrulama — kayıtlı cihazdan giriş
        /// POST /api/auth/verify-webauthn
        /// </summary>
        [HttpPost("verify-webauthn")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnResultDto>>> VerifyWebAuthn([FromBody] VerifyWebAuthnDto dto)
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
                    dto.Email, dto.AssertionResponseJson, ipAddress, userAgent, dpopThumbprint);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<WebAuthnResultDto>.SuccessResult(result, result.Message ?? "Doğrulama başarılı."));
                }

                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult(result.Message ?? "Doğrulama başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyWebAuthn error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<WebAuthnResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// WebAuthn cihaz kaydı — login akışı sırasında yeni cihaz kaydetme
        /// POST /api/auth/register-device
        /// </summary>
        [HttpPost("register-device")]
        public async Task<ActionResult<ApiResponseDto<WebAuthnResultDto>>> RegisterDevice([FromBody] RegisterDeviceDto dto)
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

                var result = await _webAuthnService.CompleteRegistrationFromLoginAsync(
                    dto.Email, dto.AttestationResponseJson, dto.DeviceName,
                    ipAddress, userAgent, dpopThumbprint);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<WebAuthnResultDto>.SuccessResult(result, result.Message ?? "Cihaz kaydedildi."));
                }

                return BadRequest(ApiResponseDto<WebAuthnResultDto>.ErrorResult(result.Message ?? "Cihaz kaydı başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "RegisterDevice error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<WebAuthnResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Kayıt için email doğrulama kodu gönder
        /// </summary>
        [HttpPost("register/send-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> SendRegistrationCode([FromBody] SendVerificationCodeDto dto)
        {
            try
            {
                var result = await _authService.SendRegistrationCodeAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, "Doğrulama kodu gönderildi."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gönderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SendRegistrationCode error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Email doğrulama ve kayıt tamamlama
        /// </summary>
        [HttpPost("register/verify")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> VerifyEmailAndRegister([FromBody] VerifyEmailAndRegisterDto dto)
        {
            try
            {
                var result = await _authService.VerifyEmailAndRegisterAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseDto>.SuccessResult(result, "Kayıt başarıyla tamamlandı."));
                }

                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(result.Message ?? "Doğrulama başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyEmailAndRegister error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Şifre sıfırlama kodu gönder
        /// </summary>
        [HttpPost("password/forgot")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> ForgotPassword([FromBody] ForgotPasswordRequestDto dto)
        {
            try
            {
                var result = await _authService.SendPasswordResetCodeAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, "Şifre sıfırlama kodu gönderildi."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gönderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ForgotPassword error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Şifre sıfırlama kodu doğrulama
        /// </summary>
        [HttpPost("password/verify-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> VerifyResetCode([FromBody] VerifyResetCodeDto dto)
        {
            try
            {
                var result = await _authService.VerifyResetCodeAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, "Kod doğrulandı."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod doğrulanamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyResetCode error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Yeni şifre belirleme
        /// </summary>
        [HttpPost("password/reset")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> ResetPassword([FromBody] SetNewPasswordDto dto)
        {
            try
            {
                var result = await _authService.SetNewPasswordAsync(dto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseDto>.SuccessResult(result, "Şifre başarıyla güncellendi."));
                }

                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(result.Message ?? "Şifre güncellenemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ResetPassword error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        #region Device Change Request (Unauthenticated)

        /// <summary>
        /// Cihaz değişiklik talebi - Step 1: Email'e OTP gönder
        /// POST /api/auth/device-change/send-code
        /// </summary>
        [HttpPost("device-change/send-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> SendDeviceChangeCode(
            [FromBody] DeviceChangeSendCodeDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(
                    $"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var result = await _authService.SendDeviceChangeCodeAsync(dto);

                if (result.Success)
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, result.Message ?? "Kod gönderildi."));

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gönderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SendDeviceChangeCode error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Cihaz değişiklik talebi - Step 2: OTP doğrula
        /// POST /api/auth/device-change/verify-code
        /// </summary>
        [HttpPost("device-change/verify-code")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeVerifyResponseDto>>> VerifyDeviceChangeCode(
            [FromBody] DeviceChangeVerifyCodeDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult(
                    $"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var result = await _authService.VerifyDeviceChangeCodeAsync(dto);

                if (result.Success)
                    return Ok(ApiResponseDto<DeviceChangeVerifyResponseDto>.SuccessResult(result, result.Message ?? "Kod doğrulandı."));

                return BadRequest(ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult(result.Message ?? "Kod doğrulanamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyDeviceChangeCode error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Cihaz değişiklik talebi - Step 3: Talep oluştur (multipart — belge yükleme)
        /// POST /api/auth/device-change/submit
        /// </summary>
        [HttpPost("device-change/submit")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeSubmitResponseDto>>> SubmitDeviceChangeRequest(
            [FromForm] DeviceChangeSubmitDto dto,
            IFormFile? document)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                    $"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                string? documentPath = null;

                // Belge yükleme (opsiyonel)
                if (document != null && document.Length > 0)
                {
                    // Boyut kontrolü: max 10MB
                    if (document.Length > 10 * 1024 * 1024)
                    {
                        return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                            "Dosya boyutu en fazla 10 MB olabilir."));
                    }

                    // Uzantı kontrolü
                    var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx" };
                    var ext = Path.GetExtension(document.FileName).ToLowerInvariant();
                    if (!allowedExtensions.Contains(ext))
                    {
                        return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(
                            "Desteklenmeyen dosya formatı. İzin verilen: JPG, PNG, PDF, DOC, DOCX"));
                    }

                    // Dosyayı kaydet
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

                if (result.Success)
                    return Ok(ApiResponseDto<DeviceChangeSubmitResponseDto>.SuccessResult(result, result.Message ?? "Talep oluşturuldu."));

                return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(result.Message ?? "Talep oluşturulamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SubmitDeviceChangeRequest error for {Email}", dto.Email);
                return StatusCode(500, ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        #endregion

        #region Deprecated Endpoints

        [HttpPost("register")]
        [Obsolete("Bu endpoint artık kullanılmıyor. Lütfen /register/send-code ve /register/verify endpoint'lerini kullanın.")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> Register([FromBody] RegisterDto registerDto)
        {
            return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                "Bu kayıt yöntemi artık kullanılmıyor. Lütfen email doğrulamalı kayıt sistemini kullanın."));
        }

        [HttpPost("forgot-password")]
        [Obsolete("Bu endpoint artık kullanılmıyor. Lütfen /password/forgot endpoint'ini kullanın.")]
        public async Task<ActionResult<ApiResponseDto<ForgotPasswordResponseDto>>> OldForgotPassword([FromBody] ForgotPasswordDto forgotPasswordDto)
        {
            return BadRequest(ApiResponseDto<ForgotPasswordResponseDto>.ErrorResult(
                "Bu şifre sıfırlama yöntemi artık kullanılmıyor. Lütfen yeni sistemi kullanın."));
        }

        [HttpPost("reset-password")]
        [Obsolete("Bu endpoint artık kullanılmıyor. Lütfen /password/reset endpoint'ini kullanın.")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> OldResetPassword([FromBody] ResetPasswordDto resetPasswordDto)
        {
            return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(
                "Bu şifre sıfırlama yöntemi artık kullanılmıyor. Lütfen yeni sistemi kullanın."));
        }

        #endregion

        #region Helper Methods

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

        /// <summary>
        /// DPoP header'dan JWK thumbprint çıkarır (login sırasında cnf claim'ine gömülür).
        /// DPoP header yoksa null döner (Bearer uyumluluk modu).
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

        #endregion
    }
}
