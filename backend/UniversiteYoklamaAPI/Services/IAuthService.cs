using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAuthService
    {
        // ==================== YENİ: Cihaz destekli login ====================
        
        /// <summary>
        /// Cihaz bilgisi ile login - Öğrenciler için cihaz kontrolü yapar
        /// </summary>
        Task<AuthResponseWithDeviceDto> LoginWithDeviceAsync(LoginWithDeviceDto loginDto, string? ipAddress, string? userAgent);
        
        // ==================== Mevcut metodlar (geriye uyumluluk) ====================
        
        Task<AuthResponseDto> LoginAsync(LoginDto loginDto);
        Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto);
        
        // Email doğrulamalı kayıt metodları
        Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto);
        Task<AuthResponseDto> VerifyEmailAndRegisterAsync(VerifyEmailAndRegisterDto dto);
        
        // Şifre sıfırlama metodları
        Task<SendCodeResponseDto> SendPasswordResetCodeAsync(ForgotPasswordRequestDto dto);
        Task<SendCodeResponseDto> VerifyResetCodeAsync(VerifyResetCodeDto dto);
        Task<AuthResponseDto> SetNewPasswordAsync(SetNewPasswordDto dto);
        
        // Eski metodlar (geriye uyumluluk için)
        Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto);
        Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto);
    }
}