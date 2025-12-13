using Microsoft.AspNetCore.Mvc;
using System.Linq;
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

        [HttpPost("login")]
        public async Task<ActionResult<ApiResponseDto<AuthResponseDto>>> Login([FromBody] LoginDto loginDto)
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
                _logger.LogError(ex, "Login error");
                return StatusCode(500, ApiResponseDto<AuthResponseDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        // Yeni kayıt sistemi - Email doğrulama kodu gönder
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

        // Email doğrulama ve kayıt tamamlama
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

        // Yeni şifre sıfırlama sistemi - Kod gönder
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

        // Şifre sıfırlama kodu doğrulama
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

        // Yeni şifre belirleme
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

        // Eski endpoint'ler (geriye uyumluluk için)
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
    }
}