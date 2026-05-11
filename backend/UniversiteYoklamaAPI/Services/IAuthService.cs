using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAuthService
    {

        Task<AuthResponseWithDeviceDto> LoginAsync(LoginDto loginDto, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null, string? clientPlatform = null);

        Task<AuthResponseWithDeviceDto> LoginWithBackupCodeAsync(
            BackupCodeLoginDto dto, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null);

        Task<AuthResponseDto> CompleteDeviceBindingAsync(
            int userId, string fingerprint, string? deviceName,
            string? userAgent, string? ipAddress, string? dpopKeyThumbprint,
            bool? isHardwareBacked = null, string? securityLevel = null,
            string? deviceModel = null, string? osVersion = null, string? brand = null);


        Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto);

        Task<SendCodeResponseDto> CheckRegistrationAvailabilityAsync(RegisterCheckAvailabilityDto dto);
        Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto);
        Task<AuthResponseDto> VerifyEmailAndRegisterAsync(VerifyEmailAndRegisterDto dto);

        Task<SendCodeResponseDto> SendPasswordResetCodeAsync(ForgotPasswordRequestDto dto);
        Task<SendCodeResponseDto> VerifyResetCodeAsync(VerifyResetCodeDto dto);
        Task<AuthResponseDto> SetNewPasswordAsync(SetNewPasswordDto dto);

        Task<AuthResponseDto> ChangePasswordAsync(int userId, ChangePasswordDto dto);

        Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto);
        Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto);


        Task<SendCodeResponseDto> SendDeviceChangeCodeAsync(DeviceChangeSendCodeDto dto);

        Task<DeviceChangeVerifyResponseDto> VerifyDeviceChangeCodeAsync(DeviceChangeVerifyCodeDto dto);

        Task<DeviceChangeSubmitResponseDto> SubmitDeviceChangeRequestAsync(
            string email, string verifiedToken, string reason, string? documentPath);

        string GenerateAccessTokenForUser(Models.User user, string? dpopKeyThumbprint);
    }
}
