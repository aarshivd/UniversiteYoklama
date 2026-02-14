using System.Net;
using System.Net.Mail;

namespace UniversiteYoklamaAPI.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<bool> SendEmailAsync(string toEmail, string subject, string body)
        {
            try
            {
                var emailSettings = _configuration.GetSection("EmailSettings");
                var smtpHost = emailSettings["SmtpHost"] ?? "smtp.ozal.edu.tr";
                var smtpPort = int.Parse(emailSettings["SmtpPort"] ?? "587");
                var smtpUser = emailSettings["SmtpUser"];
                var smtpPassword = emailSettings["SmtpPassword"];
                var fromEmail = emailSettings["FromEmail"] ?? "yoklama@ozal.edu.tr";
                var fromName = emailSettings["FromName"] ?? "Malatya Turgut Özal Üniversitesi Yoklama Sistemi";

                if (string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPassword))
                {
                    _logger.LogError("SMTP credentials are not configured properly.");
                    return false;
                }

                using (var client = new SmtpClient(smtpHost, smtpPort))
                {
                    client.EnableSsl = true;
                    client.Credentials = new NetworkCredential(smtpUser, smtpPassword);

                    var mailMessage = new MailMessage
                    {
                        From = new MailAddress(fromEmail, fromName),
                        Subject = subject,
                        Body = body,
                        IsBodyHtml = true
                    };

                    mailMessage.To.Add(toEmail);

                    await client.SendMailAsync(mailMessage);
                    _logger.LogInformation($"Email sent successfully to {toEmail}");
                    return true;
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send email to {toEmail}. Details: {ex.Message}");
                // Hata durumunda her zaman false dön
                return false;
            }
        }

        public async Task<bool> SendVerificationCodeAsync(string toEmail, string code)
        {
            var subject = "MTÜ Yoklama Sistemi - Email Doğrulama Kodu";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Özal Üniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Yoklama Otomasyonu</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba,</p>
                        <p style='color: #374151; font-size: 16px;'>
                            MTÜ Yoklama Sistemi'ne kayıt olmanız için email adresinizi doğrulamanız gerekmektedir.
                        </p>
                        <div style='background-color: #1e40af; color: white; padding: 20px; border-radius: 5px; text-align: center; margin: 30px 0;'>
                            <p style='margin: 0; font-size: 14px;'>Doğrulama Kodunuz:</p>
                            <h1 style='margin: 10px 0; font-size: 36px; letter-spacing: 5px;'>{code}</h1>
                        </div>
                        <p style='color: #6b7280; font-size: 14px; text-align: center;'>
                            Bu kod <strong>3 dakika</strong> boyunca geçerlidir.
                        </p>
                        <p style='color: #6b7280; font-size: 12px; margin-top: 30px;'>
                            Bu email'i siz talep etmediyseniz, lütfen dikkate almayınız.
                        </p>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            © 2024 Malatya Turgut Özal Üniversitesi - Bilgi İşlem Daire Başkanlığı
                        </p>
                    </div>
                </body>
                </html>";

            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendPasswordResetCodeAsync(string toEmail, string code)
        {
            var subject = "MTÜ Yoklama Sistemi - Şifre Sıfırlama Kodu";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Özal Üniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Yoklama Otomasyonu</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba,</p>
                        <p style='color: #374151; font-size: 16px;'>
                            Şifrenizi sıfırlamak için aşağıdaki doğrulama kodunu kullanabilirsiniz.
                        </p>
                        <div style='background-color: #dc2626; color: white; padding: 20px; border-radius: 5px; text-align: center; margin: 30px 0;'>
                            <p style='margin: 0; font-size: 14px;'>Şifre Sıfırlama Kodunuz:</p>
                            <h1 style='margin: 10px 0; font-size: 36px; letter-spacing: 5px;'>{code}</h1>
                        </div>
                        <p style='color: #6b7280; font-size: 14px; text-align: center;'>
                            Bu kod <strong>3 dakika</strong> boyunca geçerlidir.
                        </p>
                        <div style='background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0;'>
                            <p style='color: #991b1b; font-size: 14px; margin: 0;'>
                                <strong>⚠️ Güvenlik Uyarısı:</strong> Bu kodu kimseyle paylaşmayınız.
                            </p>
                        </div>
                        <p style='color: #6b7280; font-size: 12px; margin-top: 30px;'>
                            Bu işlemi siz yapmadıysanız, lütfen şifrenizi değiştirin ve sistem yöneticisine bildirin.
                        </p>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            © 2026 Malatya Turgut Özal Üniversitesi - Bilgi İşlem Daire Başkanlığı
                        </p>
                    </div>
                </body>
                </html>";

            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendDeviceChangeVerificationCodeAsync(string toEmail, string code)
        {
            var subject = "MTÜ Yoklama Sistemi - Cihaz Değişiklik Doğrulama Kodu";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Özal Üniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz Değişiklik Doğrulaması</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba,</p>
                        <p style='color: #374151; font-size: 16px;'>
                            Cihaz değişiklik talebi oluşturmak için aşağıdaki doğrulama kodunu kullanabilirsiniz.
                        </p>
                        <div style='background-color: #d97706; color: white; padding: 20px; border-radius: 5px; text-align: center; margin: 30px 0;'>
                            <p style='margin: 0; font-size: 14px;'>Doğrulama Kodunuz:</p>
                            <h1 style='margin: 10px 0; font-size: 36px; letter-spacing: 5px;'>{code}</h1>
                        </div>
                        <p style='color: #6b7280; font-size: 14px; text-align: center;'>
                            Bu kod <strong>3 dakika</strong> boyunca geçerlidir.
                        </p>
                        <div style='background-color: #fffbeb; border-left: 4px solid #d97706; padding: 15px; margin: 20px 0;'>
                            <p style='color: #92400e; font-size: 14px; margin: 0;'>
                                <strong>⚠️ Güvenlik Uyarısı:</strong> Bu kodu kimseyle paylaşmayınız. Bu işlemi siz yapmadıysanız, dikkate almayınız.
                            </p>
                        </div>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            © 2026 Malatya Turgut Özal Üniversitesi - Bilgi İşlem Daire Başkanlığı
                        </p>
                    </div>
                </body>
                </html>";

            return await SendEmailAsync(toEmail, subject, body);
        }
    }
}