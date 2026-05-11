namespace UniversiteYoklamaAPI.Services
{
    public interface IEmailService
    {
        Task<bool> SendEmailAsync(string toEmail, string subject, string body);
        Task<bool> SendVerificationCodeAsync(string toEmail, string code);
        Task<bool> SendPasswordResetCodeAsync(string toEmail, string code);
        Task<bool> SendDeviceChangeVerificationCodeAsync(string toEmail, string code);

        Task<bool> SendSuspiciousDeviceAlertAsync(string fingerprintHash, int threatCount, IEnumerable<string> threatTypes);
    }
}
