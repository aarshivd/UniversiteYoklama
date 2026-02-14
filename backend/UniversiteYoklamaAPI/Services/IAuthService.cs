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
        
        // Cihaz değişiklik metodları (unauthenticated 3-step flow)
        Task<SendCodeResponseDto> SendDeviceChangeCodeAsync(DeviceChangeSendCodeDto dto, string? ipAddress, string? userAgent);
        Task<DeviceChangeVerifyResponseDto> VerifyDeviceChangeCodeAsync(DeviceChangeVerifyCodeDto dto, string? ipAddress, string? userAgent);
        Task<DeviceChangeSubmitResponseDto> SubmitDeviceChangeRequestAsync(DeviceChangeSubmitDto dto, string? ipAddress, string? userAgent);

        // Eski metodlar (geriye uyumluluk için)
        Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto);
        Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto);
    }
}