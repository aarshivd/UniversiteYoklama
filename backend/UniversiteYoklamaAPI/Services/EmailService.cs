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
                    logger.LogCritical("SMTP kimlik bilgileri yapÄ±landÄ±rÄ±lmamÄ±ÅŸ. E-posta gÃ¶nderimleri baÅŸarÄ±sÄ±z olacak. SMTP_USER ve SMTP_PASSWORD env var ayarlayÄ±n.");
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
                    ?? "Malatya Turgut Ã–zal Ãœniversitesi Yoklama Sistemi";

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
                                        <strong style='color: {accentColor};'>GÃ¼venlik UyarÄ±sÄ±:</strong> {warningText}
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
                            <img src='cid:mtu-logo' alt='MTÃœ Logo' width='72' height='72' style='display: block; margin: 0 auto 16px auto; border-radius: 12px;' />
                            <h1 style='margin: 0 0 4px 0; color: #ffffff; font-size: 18px; font-weight: 700; letter-spacing: 0.5px;'>Malatya Turgut Ã–zal Ãœniversitesi</h1>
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
                                Bu kod <strong style='color: #262F59;'>3 dakika</strong> boyunca geÃ§erlidir.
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
                                Â© 2026 Malatya Turgut Ã–zal Ãœniversitesi<br/>Bilgi Ä°ÅŸlem Daire BaÅŸkanlÄ±ÄŸÄ±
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
            var subject = "MTÃœ Yoklama Sistemi - Email DoÄŸrulama Kodu";
            var body = BuildEmailTemplate(
                title: "DoÄŸrulama Kodu",
                message: "MTÃœ Yoklama Sistemi'ne kayÄ±t olmanÄ±z iÃ§in e-posta adresinizi doÄŸrulamanÄ±z gerekmektedir. AÅŸaÄŸÄ±daki kodu kullanarak kaydÄ±nÄ±zÄ± tamamlayabilirsiniz.",
                code: code,
                accentColor: "#12A7CD",
                accentLightBg: "#e8f7fb",
                warningText: "",
                footerNote: "Bu e-postayÄ± siz talep etmediyseniz, lÃ¼tfen dikkate almayÄ±nÄ±z."
            );
            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendPasswordResetCodeAsync(string toEmail, string code)
        {
            var subject = "MTÃœ Yoklama Sistemi - Åifre SÄ±fÄ±rlama Kodu";
            var body = BuildEmailTemplate(
                title: "Åifre SÄ±fÄ±rlama Kodu",
                message: "HesabÄ±nÄ±z iÃ§in ÅŸifre sÄ±fÄ±rlama talebinde bulunuldu. AÅŸaÄŸÄ±daki kodu kullanarak yeni ÅŸifrenizi belirleyebilirsiniz.",
                code: code,
                accentColor: "#EF7F1A",
                accentLightBg: "#fef4e8",
                warningText: "Bu kodu kimseyle paylaÅŸmayÄ±nÄ±z.",
                footerNote: "Bu iÅŸlemi siz yapmadÄ±ysanÄ±z, lÃ¼tfen ÅŸifrenizi deÄŸiÅŸtirin ve sistem yÃ¶neticisine bildirin."
            );
            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendDeviceChangeVerificationCodeAsync(string toEmail, string code)
        {
            var subject = "MTÃœ Yoklama Sistemi - Cihaz DeÄŸiÅŸiklik DoÄŸrulama Kodu";
            var body = BuildEmailTemplate(
                title: "Cihaz DeÄŸiÅŸiklik Kodu",
                message: "HesabÄ±nÄ±zda cihaz deÄŸiÅŸiklik talebi oluÅŸturulmuÅŸtur. AÅŸaÄŸÄ±daki kodu kullanarak iÅŸlemi onaylayabilirsiniz.",
                code: code,
                accentColor: "#B99C71",
                accentLightBg: "#f9f6f1",
                warningText: "Bu kodu kimseyle paylaÅŸmayÄ±nÄ±z. Bu iÅŸlemi siz yapmadÄ±ysanÄ±z dikkate almayÄ±nÄ±z.",
                footerNote: "Cihaz deÄŸiÅŸiklik talepleri yÃ¶netici onayÄ±na tabidir."
            );
            return await SendEmailAsync(toEmail, subject, body);
        }

        public async Task<bool> SendSuspiciousDeviceAlertAsync(string fingerprintHash, int threatCount, IEnumerable<string> threatTypes)
        {
            var adminEmail = _configuration["EmailSettings:AdminAlertEmail"]
                ?? _configuration["EmailSettings:FromEmail"];
            if (string.IsNullOrEmpty(adminEmail))
            {
                _logger.LogWarning("Suspicious device alert: admin email yapÄ±landÄ±rÄ±lmamÄ±ÅŸ, mail atÄ±lmadÄ±.");
                return false;
            }

            var fpSuffix = fingerprintHash.Length > 8 ? fingerprintHash[^8..] : fingerprintHash;
            var threatList = string.Join(", ", threatTypes);
            var subject = $"âš ï¸ MTÃœ Yoklama: ÅÃ¼pheli Cihaz Auto-Block (#{fpSuffix})";
            var body = $@"
<h2>RASP Auto-Block Tetiklendi</h2>
<p>Son 24 saat iÃ§inde aynÄ± cihaz fingerprint'inden <b>{threatCount}</b> block-severity tehdit tespit edildi.</p>
<ul>
  <li><b>Fingerprint son 8 char:</b> {fpSuffix}</li>
  <li><b>Threat sayÄ±sÄ±:</b> {threatCount}</li>
  <li><b>Threat tipleri:</b> {threatList}</li>
  <li><b>Tarih:</b> {UniversiteYoklamaAPI.Helpers.TimeHelper.Now:u}</li>
</ul>
<p>Bu fingerprint'le aktif tÃ¼m <code>StudentDevice</code> kayÄ±tlarÄ± otomatik <code>IsActive=0</code> yapÄ±ldÄ±, ilgili kullanÄ±cÄ±larÄ±n token version'Ä± arttÄ±rÄ±ldÄ±.</p>
<p>Detay iÃ§in admin panelinde <code>/admin/security/threats</code> sayfasÄ±nÄ± inceleyiniz.</p>";
            return await SendEmailAsync(adminEmail, subject, body);
        }
    }
}
