using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAuthService
    {
        Task<AuthResponseDto> LoginAsync(LoginDto loginDto);
        Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto);
        
        // Yeni email doğrulamalı kayıt metodları
        Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto);
        Task<AuthResponseDto> VerifyEmailAndRegisterAsync(VerifyEmailAndRegisterDto dto);
        
        // Yeni şifre sıfırlama metodları
        Task<SendCodeResponseDto> SendPasswordResetCodeAsync(ForgotPasswordRequestDto dto);
        Task<SendCodeResponseDto> VerifyResetCodeAsync(VerifyResetCodeDto dto);
        Task<AuthResponseDto> SetNewPasswordAsync(SetNewPasswordDto dto);
        
        // Eski metodlar (geriye uyumluluk için)
        Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto);
        Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto);
    }
}