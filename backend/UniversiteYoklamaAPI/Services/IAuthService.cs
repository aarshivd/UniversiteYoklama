using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAuthService
    {
        // ==================== WebAuthn-Zorunlu Login ====================

        /// <summary>
        /// E-posta + şifre doğrulama → Öğrenciler için WebAuthn yönlendirmesi
        /// Öğretmen/Admin'ler doğrudan JWT alır.
        /// dpopKeyThumbprint: DPoP public key thumbprint (sender-constrained token için, opsiyonel)
        /// </summary>
        Task<AuthResponseWithDeviceDto> LoginAsync(LoginDto loginDto, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null);

        // ==================== Kayıt ====================

        Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto);

        // Email doğrulamalı kayıt metodları
        Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto);
        Task<AuthResponseDto> VerifyEmailAndRegisterAsync(VerifyEmailAndRegisterDto dto);

        // Şifre sıfırlama metodları
        Task<SendCodeResponseDto> SendPasswordResetCodeAsync(ForgotPasswordRequestDto dto);
        Task<SendCodeResponseDto> VerifyResetCodeAsync(VerifyResetCodeDto dto);
        Task<AuthResponseDto> SetNewPasswordAsync(SetNewPasswordDto dto);

        // Oturum açık kullanıcı şifre değiştirme (ForcePasswordChange sıfırlama dahil)
        Task<AuthResponseDto> ChangePasswordAsync(int userId, ChangePasswordDto dto);

        // Eski metodlar (geriye uyumluluk için)
        Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto);
        Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto);

        // ==================== Cihaz Değişiklik Talebi (Giriş Yapmadan) ====================

        /// <summary>
        /// Step 1: Öğrenci email'ine 6 haneli OTP kodu gönderir
        /// </summary>
        Task<SendCodeResponseDto> SendDeviceChangeCodeAsync(DeviceChangeSendCodeDto dto);

        /// <summary>
        /// Step 2: OTP kodunu doğrular ve tek kullanımlık verified token döner
        /// </summary>
        Task<DeviceChangeVerifyResponseDto> VerifyDeviceChangeCodeAsync(DeviceChangeVerifyCodeDto dto);

        /// <summary>
        /// Step 3: Verified token ile cihaz değişiklik talebi oluşturur
        /// </summary>
        Task<DeviceChangeSubmitResponseDto> SubmitDeviceChangeRequestAsync(
            string email, string verifiedToken, string reason, string? documentPath);
    }
}
