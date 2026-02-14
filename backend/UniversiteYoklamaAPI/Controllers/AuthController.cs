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
        private readonly ILogger<AuthController> _logger;

        public AuthController(IAuthService authService, ILogger<AuthController> logger)
        {
            _authService = authService;
            _logger = logger;
        }

        /// <summary>
        /// Cihaz destekli giriş - Öğrenciler için cihaz doğrulaması yapar
        /// Frontend deviceFingerprint göndermelidir (FingerprintJS veya benzeri)
        /// </summary>
        [HttpPost("login")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseWithDeviceDto>>> Login([FromBody] LoginWithDeviceDto loginDto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                // IP ve User-Agent bilgilerini al
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var result = await _authService.LoginWithDeviceAsync(loginDto, ipAddress, userAgent);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseWithDeviceDto>.SuccessResult(result, result.Message ?? "Giriş başarılı."));
                }

                // Device mismatch durumunda 403 dön
                if (result.ErrorCode == DeviceErrorCodes.DeviceMismatch)
                {
                    return StatusCode(403, ApiResponseDto<AuthResponseWithDeviceDto>.ErrorResult(result.Message ?? "Cihaz uyuşmazlığı.", result, null));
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
        /// Eski login endpoint - Geriye uyumluluk için
        /// Öğrenciler bu endpoint'i kullanamazlar
        /// </summary>
        [HttpPost("login/legacy")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> LegacyLogin([FromBody] LoginDto loginDto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var result = await _authService.LoginAsync(loginDto);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<AuthResponseDto>.SuccessResult(result, "Giriş başarılı."));
                }

                return BadRequest(ApiResponseDto<AuthResponseDto>.ErrorResult(result.Message ?? "Giriş başarısız."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Legacy login error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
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

        #region Device Change (Unauthenticated 3-Step Flow)

        /// <summary>
        /// Step 1: Cihaz değişiklik için email doğrulama kodu gönder
        /// </summary>
        [HttpPost("device-change/send-code")]
        public async Task<ActionResult<ApiResponseDto<SendCodeResponseDto>>> SendDeviceChangeCode([FromBody] DeviceChangeSendCodeDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var result = await _authService.SendDeviceChangeCodeAsync(dto, ipAddress, userAgent);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<SendCodeResponseDto>.SuccessResult(result, result.Message ?? "Doğrulama kodu gönderildi."));
                }

                return BadRequest(ApiResponseDto<SendCodeResponseDto>.ErrorResult(result.Message ?? "Kod gönderilemedi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SendDeviceChangeCode error");
                return StatusCode(500, ApiResponseDto<SendCodeResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Step 2: Cihaz değişiklik doğrulama kodunu onayla
        /// </summary>
        [HttpPost("device-change/verify-code")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeVerifyResponseDto>>> VerifyDeviceChangeCode([FromBody] DeviceChangeVerifyCodeDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var result = await _authService.VerifyDeviceChangeCodeAsync(dto, ipAddress, userAgent);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<DeviceChangeVerifyResponseDto>.SuccessResult(result, result.Message ?? "Kod doğrulandı."));
                }

                return BadRequest(ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult(result.Message ?? "Kod doğrulanamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyDeviceChangeCode error");
                return StatusCode(500, ApiResponseDto<DeviceChangeVerifyResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Step 3: Cihaz değişiklik talebini oluştur
        /// </summary>
        [HttpPost("device-change/submit")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeSubmitResponseDto>>> SubmitDeviceChange([FromBody] DeviceChangeSubmitDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var result = await _authService.SubmitDeviceChangeRequestAsync(dto, ipAddress, userAgent);

                if (result.Success)
                {
                    return Ok(ApiResponseDto<DeviceChangeSubmitResponseDto>.SuccessResult(result, result.Message ?? "Talep oluşturuldu."));
                }

                return BadRequest(ApiResponseDto<DeviceChangeSubmitResponseDto>.ErrorResult(result.Message ?? "Talep oluşturulamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SubmitDeviceChange error");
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

        /// <summary>
        /// İstemci IP adresini al
        /// </summary>
        private string? GetClientIpAddress()
        {
            // Proxy arkasındaysa X-Forwarded-For header'ını kontrol et
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',').FirstOrDefault()?.Trim();
            }

            // X-Real-IP header'ını kontrol et
            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            // Doğrudan bağlantı IP'si
            return HttpContext.Connection.RemoteIpAddress?.ToString();
        }

        #endregion
    }
}