using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using Polly;
using Polly.Retry;

namespace UniversiteYoklamaAPI.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;
        private readonly IWebHostEnvironment _env;
        private readonly string? _logoBase64;

        private static readonly ResiliencePipeline _smtpRetryPipeline = new ResiliencePipelineBuilder()
            .AddRetry(new RetryStrategyOptions
            {
                ShouldHandle = new PredicateBuilder().Handle<SmtpException>().Handle<InvalidOperationException>(),
                MaxRetryAttempts = 2,
                BackoffType = DelayBackoffType.Constant,
                Delay = TimeSpan.FromSeconds(2)
            })
            .Build();

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger, IWebHostEnvironment env)
        {
            _configuration = configuration;
            _logger = logger;
            _env = env;

            if (env.IsProduction())
            {
                var smtpUser = Environment.GetEnvironmentVariable("SMTP_USER")
                    ?? configuration.GetSection("EmailSettings")["SmtpUser"];
                var smtpPassword = Environment.GetEnvironmentVariable("SMTP_PASSWORD")
                    ?? configuration.GetSection("EmailSettings")["SmtpPassword"];

                if (string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPassword))
                    logger.LogCritical("SMTP kimlik bilgileri yapılandırılmamış. E-posta gönderimleri başarısız olacak. SMTP_USER ve SMTP_PASSWORD env var ayarlayın.");
            }

            var logoPath = Path.Combine(env.ContentRootPath, "wwwroot", "images", "mtu-logo.png");
            if (File.Exists(logoPath))
            {
                var logoBytes = File.ReadAllBytes(logoPath);
                _logoBase64 = Convert.ToBase64String(logoBytes);
            }
        }

        private static bool LooksLikePlaceholder(string? s) =>
            !string.IsNullOrWhiteSpace(s) &&
            (s.Contains("TO_BE_SET", StringComparison.OrdinalIgnoreCase) ||
             s.Contains("YOUR_", StringComparison.OrdinalIgnoreCase) ||
             s.Contains("GERCEK_", StringComparison.OrdinalIgnoreCase));

        public async Task<bool> SendEmailAsync(string toEmail, string subject, string body)
        {
            try
            {
                var emailSettings = _configuration.GetSection("EmailSettings");
                var smtpHost = emailSettings["SmtpHost"] ?? "smtp.ozal.edu.tr";
                var smtpPort = int.Parse(emailSettings["SmtpPort"] ?? "587");
                var smtpUser = Environment.GetEnvironmentVariable("SMTP_USER") ?? emailSettings["SmtpUser"];
                var smtpPassword = Environment.GetEnvironmentVariable("SMTP_PASSWORD") ?? emailSettings["SmtpPassword"];
                var fromEmail = Environment.GetEnvironmentVariable("SMTP_FROM_EMAIL")
                    ?? (string.IsNullOrWhiteSpace(emailSettings["FromEmail"]) ? null : emailSettings["FromEmail"])
                    ?? smtpUser;
                var fromName = Environment.GetEnvironmentVariable("SMTP_FROM_NAME")
                    ?? (string.IsNullOrWhiteSpace(emailSettings["FromName"]) ? null : emailSettings["FromName"])
                    ?? "Malatya Turgut Özal Üniversitesi Yoklama Sistemi";

                if (string.IsNullOrWhiteSpace(smtpUser) || string.IsNullOrWhiteSpace(smtpPassword) ||
                    LooksLikePlaceholder(smtpUser) || LooksLikePlaceholder(smtpPassword) ||
                    LooksLikePlaceholder(fromEmail))
                {
                    _logger.LogError(
                        "SMTP not configured. Set env vars SMTP_USER, SMTP_PASSWORD (optionally SMTP_FROM_EMAIL/SMTP_FROM_NAME) " +
                        "or use 'dotnet user-secrets'. Current SmtpUser='{User}', FromEmail='{From}'.",
                        smtpUser, fromEmail);
                    return false;
                }

                if (!MailAddress.TryCreate(fromEmail, out _))
                {
                    _logger.LogError("FromEmail '{From}' is not a valid email format. " +
                                     "Check appsettings:EmailSettings:FromEmail or SMTP_FROM_EMAIL env var.", fromEmail);
                    return false;
                }

                using var client = new SmtpClient(smtpHost, smtpPort);
                client.Timeout = 8_000;
                client.EnableSsl = true;
                client.Credentials = new NetworkCredential(smtpUser, smtpPassword);

                using var mailMessage = new MailMessage();
                mailMessage.From = new MailAddress(fromEmail, fromName);
                mailMessage.To.Add(toEmail);
                mailMessage.Subject = subject;

                if (!string.IsNullOrEmpty(_logoBase64))
                {
                    var htmlView = AlternateView.CreateAlternateViewFromString(body, null, MediaTypeNames.Text.Html);
                    var logoBytes = Convert.FromBase64String(_logoBase64);
                    var logoStream = new MemoryStream(logoBytes);
                    var logoResource = new LinkedResource(logoStream, MediaTypeNames.Image.Png)
                    {
                        ContentId = "mtu-logo",
                        TransferEncoding = TransferEncoding.Base64
                    };
                    htmlView.LinkedResources.Add(logoResource);
                    mailMessage.AlternateViews.Add(htmlView);
                }
                else
                {
                    mailMessage.Body = body;
                    mailMessage.IsBodyHtml = true;
                }

                await _smtpRetryPipeline.ExecuteAsync(async ct =>
                    await client.SendMailAsync(mailMessage, ct));
                _logger.LogInformation("Email sent successfully to {ToEmail}", toEmail);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {ToEmail}. Details: {Message}", toEmail, ex.Message);
                return false;
            }
        }


        private static string BuildEmailTemplate(string title, string message, string code, string accentColor, string accentLightBg, string warningText, string footerNote)
        {
            var warningHtml = string.IsNullOrEmpty(warningText) ? "" : $@"
                <tr>
                    <td style='padding: 0 40px 24px 40px;'>
                        <table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='background-color: {accentLightBg}; border-left: 4px solid {accentColor}; border-radius: 0 8px 8px 0;'>
                            <tr>
                                <td style='padding: 14px 18px;'>
                                    <p style='margin: 0; color: #444443; font-size: 13px; line-height: 1.5;'>
                                        <strong style='color: {accentColor};'>Güvenlik Uyarısı:</strong> {warningText}
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>";

            return $@"<!DOCTYPE html>
<html lang='tr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>{title}</title>
</head>
<body style='margin: 0; padding: 0; background-color: #f0f1f4; font-family: -apple-system, BlinkMacSystemFont, ""Segoe UI"", Roboto, ""Helvetica Neue"", Arial, sans-serif;'>
    <table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='background-color: #f0f1f4; padding: 40px 16px;'>
        <tr>
            <td align='center'>
                <table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='max-width: 520px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 32px rgba(38, 47, 89, 0.10);'>

                    <!-- HEADER: Navy gradient with logo -->
                    <tr>
                        <td style='background: linear-gradient(135deg, #262F59 0%, #1e2547 50%, #161b35 100%); padding: 36px 40px 28px 40px; text-align: center;'>
                            <img src='cid:mtu-logo' alt='MTÜ Logo' width='72' height='72' style='display: block; margin: 0 auto 16px auto; border-radius: 12px;' />
                            <h1 style='margin: 0 0 4px 0; color: #ffffff; font-size: 18px; font-weight: 700; letter-spacing: 0.5px;'>Malatya Turgut Özal Üniversitesi</h1>
                            <p style='margin: 0; color: #8fd9eb; font-size: 13px; font-weight: 500; letter-spacing: 0.3px;'>Yoklama Sistemi</p>
                        </td>
                    </tr>

                    <!-- GOLD ACCENT LINE -->
                    <tr>
                        <td style='background: linear-gradient(90deg, #B99C71, #d2bd96, #B99C71); height: 3px; font-size: 0; line-height: 0;'>&nbsp;</td>
                    </tr>

                    <!-- BODY -->
                    <tr>
                        <td style='padding: 32px 40px 8px 40px;'>
                            <p style='margin: 0 0 6px 0; color: #262F59; font-size: 15px; font-weight: 400; line-height: 1.6;'>Merhaba,</p>
                            <p style='margin: 0 0 28px 0; color: #5b5b5a; font-size: 14px; line-height: 1.6;'>{message}</p>
                        </td>
                    </tr>

                    <!-- CODE BOX -->
                    <tr>
                        <td style='padding: 0 40px 8px 40px;'>
                            <table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='background: linear-gradient(135deg, {accentColor}, {accentColor}dd); border-radius: 14px; overflow: hidden;'>
                                <tr>
                                    <td style='padding: 24px 20px; text-align: center;'>
                                        <p style='margin: 0 0 8px 0; color: rgba(255,255,255,0.85); font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 2px;'>{title}</p>
                                        <p style='margin: 0; color: #ffffff; font-size: 38px; font-weight: 800; letter-spacing: 10px; font-family: ""Courier New"", monospace;'>{code}</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- TIMER -->
                    <tr>
                        <td style='padding: 16px 40px 24px 40px; text-align: center;'>
                            <p style='margin: 0; color: #8f8f8f; font-size: 13px;'>
                                Bu kod <strong style='color: #262F59;'>3 dakika</strong> boyunca geçerlidir.
                            </p>
                        </td>
                    </tr>

                    <!-- WARNING (optional) -->
                    {warningHtml}

                    <!-- FOOTER NOTE -->
                    <tr>
                        <td style='padding: 0 40px 20px 40px;'>
                            <p style='margin: 0; color: #ababab; font-size: 12px; line-height: 1.5;'>{footerNote}</p>
                        </td>
                    </tr>

                    <!-- FOOTER -->
                    <tr>
                        <td style='background-color: #f7f7f7; border-top: 1px solid #e3e3e3; padding: 20px 40px; text-align: center;'>
                            <p style='margin: 0; color: #ababab; font-size: 11px; line-height: 1.5;'>
                                © 2026 Malatya Turgut Özal Üniversitesi<br/>Bilgi İşlem Daire Başkanlığı
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>";
        }


        public async Task<bool> SendVerificationCodeAsync(string toEmail, string code)
        {
            var subject = "MTÜ Yoklama Sistemi - Email Doğrulama Kodu";
            var body = BuildEmailTemplate(
                title: "Doğrulama Kodu",
                message: "MTÜ Yoklama Sistemi'ne kayıt olmanız için e-posta adresinizi doğrulamanız gerekmektedir. Aşağıdaki kodu kullanarak kaydınızı tamamlayabilirsiniz.",
                code: code,
                accentColor: "#12A7CD",
                accentLightBg: "#e8f7fb",
                warningText: "",
                footerNote: "Bu e-postayı siz talep etmediyseniz, lütfen dikkate almayınız."
            );
            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendPasswordResetCodeAsync(string toEmail, string code)
        {
            var subject = "MTÜ Yoklama Sistemi - Şifre Sıfırlama Kodu";
            var body = BuildEmailTemplate(
                title: "Şifre Sıfırlama Kodu",
                message: "Hesabınız için şifre sıfırlama talebinde bulunuldu. Aşağıdaki kodu kullanarak yeni şifrenizi belirleyebilirsiniz.",
                code: code,
                accentColor: "#EF7F1A",
                accentLightBg: "#fef4e8",
                warningText: "Bu kodu kimseyle paylaşmayınız.",
                footerNote: "Bu işlemi siz yapmadıysanız, lütfen şifrenizi değiştirin ve sistem yöneticisine bildirin."
            );
            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendDeviceChangeVerificationCodeAsync(string toEmail, string code)
        {
            var subject = "MTÜ Yoklama Sistemi - Cihaz Değişiklik Doğrulama Kodu";
            var body = BuildEmailTemplate(
                title: "Cihaz Değişiklik Kodu",
                message: "Hesabınızda cihaz değişiklik talebi oluşturulmuştur. Aşağıdaki kodu kullanarak işlemi onaylayabilirsiniz.",
                code: code,
                accentColor: "#B99C71",
                accentLightBg: "#f9f6f1",
                warningText: "Bu kodu kimseyle paylaşmayınız. Bu işlemi siz yapmadıysanız dikkate almayınız.",
                footerNote: "Cihaz değişiklik talepleri yönetici onayına tabidir."
            );
            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendSuspiciousDeviceAlertAsync(string fingerprintHash, int threatCount, IEnumerable<string> threatTypes)
        {
            var adminEmail = _configuration["EmailSettings:AdminAlertEmail"]
                ?? _configuration["EmailSettings:FromEmail"];
            if (string.IsNullOrEmpty(adminEmail))
            {
                _logger.LogWarning("Suspicious device alert: admin email yapılandırılmamış, mail atılmadı.");
                return false;
            }

            var fpSuffix = fingerprintHash.Length > 8 ? fingerprintHash[^8..] : fingerprintHash;
            var threatList = string.Join(", ", threatTypes);
            var subject = $"⚠️ MTÜ Yoklama: Şüpheli Cihaz Auto-Block (#{fpSuffix})";
            var body = $@"
<h2>RASP Auto-Block Tetiklendi</h2>
<p>Son 24 saat içinde aynı cihaz fingerprint'inden <b>{threatCount}</b> block-severity tehdit tespit edildi.</p>
<ul>
  <li><b>Fingerprint son 8 char:</b> {fpSuffix}</li>
  <li><b>Threat sayısı:</b> {threatCount}</li>
  <li><b>Threat tipleri:</b> {threatList}</li>
  <li><b>Tarih:</b> {DateTime.UtcNow:u}</li>
</ul>
<p>Bu fingerprint'le aktif tüm <code>StudentDevice</code> kayıtları otomatik <code>IsActive=0</code> yapıldı, ilgili kullanıcıların token version'ı arttırıldı.</p>
<p>Detay için admin panelinde <code>/admin/security/threats</code> sayfasını inceleyiniz.</p>";
            return await SendEmailAsync(adminEmail, subject, body);
        }
    }
}
