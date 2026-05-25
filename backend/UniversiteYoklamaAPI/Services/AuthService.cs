using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using BCrypt.Net;

namespace UniversiteYoklamaAPI.Services
{
    public class AuthService : IAuthService
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IEmailService _emailService;
        private readonly IDeviceService _deviceService;
        private readonly IWebAuthnService _webAuthnService;
        private readonly IDeviceRiskScoreService? _riskScoreService;
        private readonly IPushNotificationService? _pushService;
        private readonly ILogger<AuthService> _logger;
        private readonly IHttpContextAccessor? _httpContextAccessor;

        public AuthService(
            ApplicationDbContext context,
            IConfiguration configuration,
            IEmailService emailService,
            IDeviceService deviceService,
            IWebAuthnService webAuthnService,
            ILogger<AuthService> logger,
            IHttpContextAccessor? httpContextAccessor = null,
            IDeviceRiskScoreService? riskScoreService = null,
            IPushNotificationService? pushService = null)
        {
            _context = context;
            _configuration = configuration;
            _emailService = emailService;
            _deviceService = deviceService;
            _webAuthnService = webAuthnService;
            _logger = logger;
            _httpContextAccessor = httpContextAccessor;
            _riskScoreService = riskScoreService;
            _pushService = pushService;
        }

        private static string FormatUserAgentLabel(string? userAgent)
        {
            if (string.IsNullOrWhiteSpace(userAgent)) return "Bilinmeyen Cihaz";
            var lower = userAgent.ToLowerInvariant();
            string browser;
            if (lower.Contains("edg/") || lower.Contains("edge/")) browser = "Edge";
            else if (lower.Contains("opr/") || lower.Contains("opera/")) browser = "Opera";
            else if (lower.Contains("firefox/")) browser = "Firefox";
            else if (lower.Contains("chrome/")) browser = "Chrome";
            else if (lower.Contains("safari/")) browser = "Safari";
            else browser = "TarayÄ±cÄ±";

            string os;
            if (lower.Contains("windows")) os = "Windows";
            else if (lower.Contains("mac") || lower.Contains("darwin")) os = "macOS";
            else if (lower.Contains("android")) os = "Android";
            else if (lower.Contains("iphone") || lower.Contains("ipad") || lower.Contains("ios")) os = "iOS";
            else if (lower.Contains("linux")) os = "Linux";
            else os = "Bilinmeyen";

            return $"{browser} - {os}";
        }

        private async Task<DeviceRiskScore> ComputeRiskAsync(int userId, StudentDevice? device)
        {
            if (_riskScoreService == null)
                return new DeviceRiskScore { UserId = userId, Score = 0, Action = RiskAction.Allow };

            var http = _httpContextAccessor?.HttpContext;
            var signals = new RiskSignals
            {
                IsHardwareBacked = device?.IsHardwareBacked,
                SecurityLevel = device?.SecurityLevel,
                DeviceIntegrityVerdict = http?.Items["DeviceIntegrity"] as string,
                AppIntegrityVerdict = http?.Items["AppIntegrity"] as string,
                AttestationVerified = device?.SecurityLevel is "strongbox" or "tee" or "secure_enclave",
            };

            if (!string.IsNullOrEmpty(device?.DeviceHash))
            {
                var since = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddHours(-1);
                var threatCounts = await _context.ThreatEvents
                    .Where(t => t.DeviceFingerprintHash == device.DeviceHash && t.CreatedAt >= since)
                    .GroupBy(t => t.Severity)
                    .Select(g => new { Severity = g.Key, Count = g.Count() })
                    .ToListAsync();
                signals.RecentBlockThreats = threatCounts.FirstOrDefault(x => x.Severity == "block")?.Count ?? 0;
                signals.RecentWarnThreats = threatCounts.FirstOrDefault(x => x.Severity == "warn")?.Count ?? 0;
            }

            var since24 = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddHours(-24);
            signals.MockLocationDetected = await _context.AuditLogs
                .AnyAsync(a => a.UserId == userId
                            && a.Action == AuditActions.MockLocationDetected
                            && a.CreatedAt >= since24);

            return await _riskScoreService.CalculateAsync(userId, device, signals);
        }

        #region WebAuthn-Zorunlu Login

        public async Task<AuthResponseWithDeviceDto> LoginAsync(LoginDto loginDto, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null, string? clientPlatform = null)
        {
            try
            {
                var isMobileClient = clientPlatform == "android" || clientPlatform == "ios";
                var emailLower = loginDto.Email.ToLower();

                var userQuery = _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department);

                var user = isMobileClient
                    ? await userQuery
                        .Include(u => u.StudentDevices.Where(d => d.IsActive))
                        .FirstOrDefaultAsync(u => u.Email.ToLower() == emailLower)
                    : await userQuery.FirstOrDefaultAsync(u => u.Email.ToLower() == emailLower);

                if (user == null || !BCrypt.Net.BCrypt.Verify(loginDto.Password, user.PasswordHash))
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginFailed,
                        null,
                        $"Email: {loginDto.Email}",
                        ipAddress,
                        userAgent,
                        "/api/auth/login",
                        false,
                        "Email veya ÅŸifre hatalÄ±");

                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email veya ÅŸifre hatalÄ±."
                    };
                }

                if (!user.IsEmailVerified)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email adresiniz henÃ¼z doÄŸrulanmamÄ±ÅŸ. LÃ¼tfen email doÄŸrulamasÄ±nÄ± tamamlayÄ±n."
                    };
                }

                if (!user.IsActive)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "HesabÄ±nÄ±z aktif deÄŸil. Sistem yÃ¶neticisi ile iletiÅŸime geÃ§in."
                    };
                }

                if (user.UserType == UserRoles.Student)
                {
                    return await HandleStudentLoginAsync(user, ipAddress, userAgent, dpopKeyThumbprint, clientPlatform);
                }

                var token = GenerateJwtToken(user, null, dpopKeyThumbprint);

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    user.Id,
                    null,
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    ForcePasswordChange = user.ForcePasswordChange
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login error for {Email}", loginDto.Email);
                return new AuthResponseWithDeviceDto
                {
                    Success = false,
                    Message = "Bir hata oluÅŸtu. LÃ¼tfen tekrar deneyin."
                };
            }
        }

        private async Task<AuthResponseWithDeviceDto> HandleStudentLoginAsync(
            User user,
            string? ipAddress,
            string? userAgent,
            string? dpopKeyThumbprint = null,
            string? clientPlatform = null)
        {
            var isMobile = clientPlatform == "android" || clientPlatform == "ios";
            if (isMobile)
            {
                if (string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginFailed, user.Id,
                        $"Mobil giriÅŸ engellendi â€” DPoP proof header'Ä± eksik (platform: {clientPlatform})",
                        ipAddress, userAgent, "/api/auth/login", false,
                        "DPoP proof header eksik");
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Cihaz gÃ¼venlik doÄŸrulamasÄ± yapÄ±lamadÄ±. " +
                                  "LÃ¼tfen sÄ±rasÄ±yla deneyin: " +
                                  "1) UygulamayÄ± tamamen kapatÄ±p yeniden aÃ§Ä±n, " +
                                  "2) Telefonu yeniden baÅŸlatÄ±n, " +
                                  "3) UygulamanÄ±n gÃ¼ncel sÃ¼rÃ¼mÃ¼nÃ¼ yÃ¼kleyin. " +
                                  "Sorun devam ederse 'Cihaz DeÄŸiÅŸiklik Talebi' yapÄ±n.",
                    };
                }

                var dpopConflict = await _deviceService.GetActiveDeviceByDPoPThumbprintAsync(dpopKeyThumbprint);
                if (dpopConflict != null && dpopConflict.UserId != user.Id)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginFailed, user.Id,
                        $"Mobil giriÅŸ engellendi â€” DPoP thumbprint baÅŸka kullanÄ±cÄ±ya (#{dpopConflict.UserId}) baÄŸlÄ±",
                        ipAddress, userAgent, "/api/auth/login", false);
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        DeviceConflict = true,
                        Message = "Bu cihaz baÅŸka bir kullanÄ±cÄ±ya kayÄ±tlÄ±. Cihaz deÄŸiÅŸiklik talebi oluÅŸturmanÄ±z gerekiyor.",
                        User = null,
                    };
                }

                var hasMobileWebAuthn = await _context.WebAuthnCredentials
                    .AnyAsync(c => c.UserId == user.Id && c.IsActive && c.Platform == DevicePlatform.Mobile);

                if (hasMobileWebAuthn)
                {
                    var options = await _webAuthnService.GetLoginOptionsAsync(user.Email, ipAddress, userAgent);
                    if (!options.Success)
                    {
                        return new AuthResponseWithDeviceDto
                        {
                            Success = false,
                            Message = options.Message ?? "WebAuthn doÄŸrulama baÅŸlatÄ±lamadÄ±."
                        };
                    }

                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginSuccess, user.Id,
                        $"Mobil WebAuthn assertion gerekli (platform: {clientPlatform})",
                        ipAddress, userAgent, "/api/auth/login", true);

                    return new AuthResponseWithDeviceDto
                    {
                        Success = true,
                        WebAuthnRequired = true,
                        WebAuthnRegistered = true,
                        Message = "Biyometrik doÄŸrulama gerekli.",
                        AssertionOptionsJson = options.OptionsJson,
                        User = MapToUserDto(user)
                    };
                }

                var activeDevices = user.StudentDevices;
                var legacyDevice = activeDevices.FirstOrDefault(d => d.Platform == DevicePlatform.Mobile);

                if (legacyDevice == null && !string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    legacyDevice = activeDevices.FirstOrDefault(d => d.DPoPKeyThumbprint == dpopKeyThumbprint);
                }

                if (legacyDevice != null)
                {
                    if (!string.IsNullOrEmpty(dpopKeyThumbprint) && legacyDevice.DPoPKeyThumbprint != dpopKeyThumbprint)
                    {
                        legacyDevice.DPoPKeyThumbprint = dpopKeyThumbprint;
                        legacyDevice.LastUsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                        await _context.SaveChangesAsync();
                    }

                    var risk = await ComputeRiskAsync(user.Id, legacyDevice);
                    if (risk.Action == RiskAction.Block)
                    {
                        await _deviceService.LogAuditAsync(
                            AuditActions.LoginFailed, user.Id,
                            $"Risk skor BLOCK: {risk.Score} ({string.Join(", ", risk.Reasons)})",
                            ipAddress, userAgent, "/api/auth/login", false);
                        return new AuthResponseWithDeviceDto
                        {
                            Success = false,
                            Message = $"GÃ¼venlik kontrolÃ¼ baÅŸarÄ±sÄ±z: {string.Join(", ", risk.Reasons)}",
                            RiskScore = risk.Score, RiskAction = risk.ActionString, RiskReasons = risk.Reasons,
                        };
                    }

                    var legacyToken = GenerateJwtToken(user, null, dpopKeyThumbprint);
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginSuccess, user.Id,
                        $"Mobil giriÅŸ (legacy StudentDevice) â€” platform: {clientPlatform}",
                        ipAddress, userAgent, "/api/auth/login", true);

                    return new AuthResponseWithDeviceDto
                    {
                        Success = true,
                        Token = legacyToken,
                        User = MapToUserDto(user),
                        ForcePasswordChange = user.ForcePasswordChange,
                        DeviceSecurityLevel = legacyDevice.SecurityLevel
                            ?? (legacyDevice.IsHardwareBacked ? "hardware" : "software"),
                        RiskScore = risk.Score, RiskAction = risk.ActionString, RiskReasons = risk.Reasons,
                        Message = "GiriÅŸ baÅŸarÄ±lÄ±"
                    };
                }

                var isDevelopmentEnv = string.Equals(
                    Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"),
                    "Development",
                    StringComparison.OrdinalIgnoreCase);
                var allowDevBypass = isDevelopmentEnv
                    && _configuration.GetValue<bool>("Security:AllowMobileBindWithoutWebAuthn", false);
                if (allowDevBypass && !string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var deviceLabel = $"{clientPlatform?.ToUpperInvariant() ?? "MOBILE"} - dev";
                    var devDevice = await _deviceService.RegisterDeviceAsync(
                        userId: user.Id,
                        fingerprint: dpopKeyThumbprint,
                        deviceName: deviceLabel,
                        userAgent: userAgent,
                        ipAddress: ipAddress,
                        dpopKeyThumbprint: dpopKeyThumbprint,
                        isHardwareBacked: false,
                        securityLevel: "software",
                        platform: DevicePlatform.Mobile);

                    var devToken = GenerateJwtToken(user, null, dpopKeyThumbprint);

                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginSuccess, user.Id,
                        $"Mobile DEV bypass â€” WebAuthn skip, JWT issued (platform: {clientPlatform})",
                        ipAddress, userAgent, "/api/auth/login", true);

                    _logger.LogWarning(
                        "Mobile dev bind â€” WebAuthn skip, JWT dÃ¶ndÃ¼rÃ¼ldÃ¼ userId={UserId}. " +
                        "Production'da Security:AllowMobileBindWithoutWebAuthn=false olmalÄ±.",
                        user.Id);

                    return new AuthResponseWithDeviceDto
                    {
                        Success = true,
                        Token = devToken,
                        User = MapToUserDto(user),
                        ForcePasswordChange = user.ForcePasswordChange,
                        DeviceSecurityLevel = "software",
                        Message = "GiriÅŸ baÅŸarÄ±lÄ± (geliÅŸtirme modu â€” WebAuthn atlandÄ±)"
                    };
                }

                var regOptions = await _webAuthnService.GetRegistrationOptionsForLoginAsync(
                    user.Id, user.Email, ipAddress, userAgent, DevicePlatform.Mobile);

                if (!regOptions.Success)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = regOptions.Message ?? "WebAuthn kayÄ±t baÅŸlatÄ±lamadÄ±."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess, user.Id,
                    $"Mobil WebAuthn kayÄ±t gerekli (platform: {clientPlatform})",
                    ipAddress, userAgent, "/api/auth/login", true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    WebAuthnRequired = true,
                    WebAuthnRegistered = false,
                    Message = "Cihaz kaydÄ± gerekli. Biyometrik kimliÄŸinizi kaydedin.",
                    RegistrationOptionsJson = regOptions.OptionsJson,
                    User = MapToUserDto(user)
                };
            }

            var webPlatform = PlatformDetector.DetectPlatform(_httpContextAccessor?.HttpContext);

            var hasCredential = await _context.WebAuthnCredentials
                .AnyAsync(c => c.UserId == user.Id && c.IsActive && c.Platform == webPlatform);

            if (hasCredential)
            {
                var options = await _webAuthnService.GetLoginOptionsAsync(
                    user.Email, ipAddress, userAgent);

                if (!options.Success)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = options.Message ?? "WebAuthn doÄŸrulama baÅŸlatÄ±lamadÄ±."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    user.Id,
                    $"WebAuthn assertion gerekli â€” credential mevcut ({PlatformDetector.GetDisplayName(webPlatform)})",
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    WebAuthnRequired = true,
                    WebAuthnRegistered = true,
                    Message = "Biyometrik doÄŸrulama gerekli.",
                    AssertionOptionsJson = options.OptionsJson,
                    User = MapToUserDto(user)
                };
            }
            else
            {
                var options = await _webAuthnService.GetRegistrationOptionsForLoginAsync(
                    user.Id, user.Email, ipAddress, userAgent, webPlatform);

                if (!options.Success)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = options.Message ?? "WebAuthn kayÄ±t baÅŸlatÄ±lamadÄ±."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    user.Id,
                    "WebAuthn registration gerekli â€” credential yok",
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    WebAuthnRequired = true,
                    WebAuthnRegistered = false,
                    Message = "Cihaz kaydÄ± gerekli. Biyometrik kimliÄŸinizi kaydedin.",
                    RegistrationOptionsJson = options.OptionsJson,
                    User = MapToUserDto(user)
                };
            }
        }

        #endregion

        #region JWT Token Generation

        public string GenerateAccessTokenForUser(User user, string? dpopKeyThumbprint)
        {
            return GenerateJwtToken(user, null, dpopKeyThumbprint);
        }

        internal string GenerateJwtToken(User user, int? webAuthnCredentialId, string? dpopKeyThumbprint = null)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.ASCII.GetBytes(_configuration["JwtSettings:Secret"]
                ?? throw new InvalidOperationException("JWT Secret not found"));

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, $"{user.FirstName} {user.LastName}"),
                new Claim(ClaimTypes.Role, user.UserType),
                new Claim("tokenVersion", user.TokenVersion.ToString())
            };

            if (!string.IsNullOrEmpty(user.StudentNumber))
            {
                claims.Add(new Claim("StudentNumber", user.StudentNumber));
            }

            if (user.DepartmentId.HasValue)
            {
                claims.Add(new Claim("DepartmentId", user.DepartmentId.Value.ToString()));
            }

            if (user.FacultyId.HasValue)
            {
                claims.Add(new Claim("FacultyId", user.FacultyId.Value.ToString()));
            }

            if (webAuthnCredentialId.HasValue)
            {
                claims.Add(new Claim("webAuthnCredentialId", webAuthnCredentialId.Value.ToString()));
                claims.Add(new Claim("authMethod", "webauthn"));
            }

            if (!string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                var cnfValue = System.Text.Json.JsonSerializer.Serialize(new { jkt = dpopKeyThumbprint });
                claims.Add(new Claim("cnf", cnfValue, ClaimValueTypes.String));
            }

            var expiryMinutes = int.Parse(_configuration["JwtSettings:ExpiryMinutes"] ?? "15");

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(expiryMinutes),
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256Signature),
                Issuer = _configuration["JwtSettings:Issuer"],
                Audience = _configuration["JwtSettings:Audience"]
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

        public async Task<AuthResponseDto> CompleteDeviceBindingAsync(
            int userId, string fingerprint, string? deviceName,
            string? userAgent, string? ipAddress, string? dpopKeyThumbprint,
            bool? isHardwareBacked = null, string? securityLevel = null,
            string? deviceModel = null, string? osVersion = null, string? brand = null)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null || !user.IsActive)
            {
                return new AuthResponseDto { Success = false, Message = "KullanÄ±cÄ± bulunamadÄ±" };
            }

            try
            {
                var hasActiveMobileDevice = await _context.StudentDevices
                    .AnyAsync(d => d.UserId == userId && d.IsActive && d.Platform == DevicePlatform.Mobile);

                if (hasActiveMobileDevice)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginFailed,
                        userId,
                        "Bind-device reddedildi â€” hesabÄ±n zaten aktif mobil cihazÄ± var",
                        ipAddress,
                        userAgent,
                        "/api/auth/bind-device",
                        false);

                    if (_pushService != null)
                    {
                        var deviceLabel = FormatUserAgentLabel(userAgent);
                        _ = Task.Run(async () =>
                        {
                            try
                            {
                                await _pushService.SendNewDeviceLoginPromptAsync(
                                    userId, deviceLabel, ipAddress ?? "", "");
                            }
                            catch (Exception ex)
                            {
                                _logger.LogWarning(ex, "Push notification (new device prompt) gÃ¶nderilemedi userId={UserId}", userId);
                            }
                        });
                    }

                    return new AuthResponseDto
                    {
                        Success = false,
                        RequireDeviceChange = true,
                        Message = "Bu hesabÄ±n zaten aktif bir mobil cihazÄ± var. Yeni cihaza geÃ§mek iÃ§in cihaz deÄŸiÅŸiklik talebi yapmalÄ±sÄ±nÄ±z."
                    };
                }

                await _deviceService.RegisterDeviceAsync(
                    userId, fingerprint, deviceName, userAgent, ipAddress, dpopKeyThumbprint, isHardwareBacked, securityLevel,
                    DevicePlatform.Mobile, deviceModel, osVersion, brand);

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    userId,
                    $"Mobil cihaz kaydÄ± tamamlandÄ± (hardware-backed: {isHardwareBacked == true}, level: {securityLevel ?? "unknown"})",
                    ipAddress,
                    userAgent,
                    "/api/auth/bind-device",
                    true);

                var token = GenerateJwtToken(user, null, dpopKeyThumbprint);
                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    DeviceSecurityLevel = securityLevel
                        ?? (isHardwareBacked == true ? "hardware" : "software"),
                    Message = "Cihaz baÅŸarÄ±yla kaydedildi"
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Device binding error for user {UserId}", userId);
                return new AuthResponseDto { Success = false, Message = "Cihaz kaydÄ± baÅŸarÄ±sÄ±z" };
            }
        }

        internal string GenerateTempToken(int userId, string? dpopKeyThumbprint = null)
        {
            if (string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                throw new InvalidOperationException(
                    "STRICT: TempToken Ã¼retmek iÃ§in DPoP key thumbprint zorunlu. " +
                    "Mobile login akÄ±ÅŸÄ±nda DPoP proof header'Ä± ile gelmiÅŸ olmalÄ±.");
            }

            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.ASCII.GetBytes(_configuration["JwtSettings:Secret"]
                ?? throw new InvalidOperationException("JWT Secret not found"));

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                new Claim("scope", "device-binding")
            };

            var cnfValue = System.Text.Json.JsonSerializer.Serialize(new { jkt = dpopKeyThumbprint });
            claims.Add(new Claim("cnf", cnfValue, ClaimValueTypes.String));

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(5),
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256Signature),
                Issuer = _configuration["JwtSettings:Issuer"],
                Audience = _configuration["JwtSettings:Audience"]
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

        #endregion

        #region Registration Methods

        public async Task<SendCodeResponseDto> CheckRegistrationAvailabilityAsync(RegisterCheckAvailabilityDto dto)
        {
            try
            {
                if (!dto.Email.ToLower().EndsWith("@ozal.edu.tr"))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sadece @ozal.edu.tr uzantÄ±lÄ± email adresleri ile kayÄ±t olunabilir."
                    };
                }

                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified && u.IsActive))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten kayÄ±tlÄ± ve doÄŸrulanmÄ±ÅŸ."
                    };
                }

                if (dto.UserType == "Student" && !string.IsNullOrEmpty(dto.StudentNumber))
                {
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified && u.IsActive))
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Bu Ã¶ÄŸrenci numarasÄ± zaten kullanÄ±mda."
                        };
                    }
                }

                if (dto.FacultyId.HasValue && dto.DepartmentId.HasValue)
                {
                    var department = await _context.Departments
                        .FirstOrDefaultAsync(d => d.Id == dto.DepartmentId.Value && d.FacultyId == dto.FacultyId.Value);

                    if (department == null)
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "GeÃ§ersiz fakÃ¼lte veya bÃ¶lÃ¼m seÃ§imi."
                        };
                    }
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Email ve bilgiler kullanÄ±labilir.",
                    Email = dto.Email
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in CheckRegistrationAvailabilityAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kontrol iÅŸleminde hata oluÅŸtu."
                };
            }
        }

        public async Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto)
        {
            try
            {
                if (!dto.Email.ToLower().EndsWith("@ozal.edu.tr"))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sadece @ozal.edu.tr uzantÄ±lÄ± email adresleri ile kayÄ±t olunabilir."
                    };
                }

                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified && u.IsActive))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten kayÄ±tlÄ± ve doÄŸrulanmÄ±ÅŸ."
                    };
                }

                if (dto.UserType == "Student" && !string.IsNullOrEmpty(dto.StudentNumber))
                {
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified && u.IsActive))
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Bu Ã¶ÄŸrenci numarasÄ± zaten kullanÄ±mda."
                        };
                    }
                }

                var department = await _context.Departments
                    .Include(d => d.Faculty)
                    .FirstOrDefaultAsync(d => d.Id == dto.DepartmentId && d.FacultyId == dto.FacultyId);

                if (department == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz fakÃ¼lte veya bÃ¶lÃ¼m seÃ§imi."
                    };
                }

                var verificationCode = GenerateVerificationCode();
                var expiryTime = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(3);

                var unverifiedUser = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() && !u.IsEmailVerified);

                if (unverifiedUser != null)
                {
                    unverifiedUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
                    unverifiedUser.FirstName = dto.FirstName;
                    unverifiedUser.LastName = dto.LastName;
                    unverifiedUser.UserType = dto.UserType;
                    unverifiedUser.StudentNumber = dto.StudentNumber;
                    unverifiedUser.FacultyId = dto.FacultyId;
                    unverifiedUser.DepartmentId = dto.DepartmentId;
                    unverifiedUser.EmailVerificationCode = verificationCode;
                    unverifiedUser.EmailVerificationCodeExpiry = expiryTime;
                    unverifiedUser.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                }
                else
                {
                    var newUser = new User
                    {
                        Email = dto.Email,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                        FirstName = dto.FirstName,
                        LastName = dto.LastName,
                        UserType = dto.UserType,
                        StudentNumber = dto.StudentNumber,
                        FacultyId = dto.FacultyId,
                        DepartmentId = dto.DepartmentId,
                        EmailVerificationCode = verificationCode,
                        EmailVerificationCodeExpiry = expiryTime,
                        IsEmailVerified = false,
                        IsActive = true,
                        TokenVersion = 0,
                        CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                        UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                    };

                    _context.Users.Add(newUser);
                }

                await _context.SaveChangesAsync();

                var emailAddress = dto.Email;
                _ = Task.Run(async () =>
                {
                    try
                    {
                        var sent = await _emailService.SendVerificationCodeAsync(emailAddress, verificationCode);
                        if (!sent)
                            _logger.LogWarning("Verification email gÃ¶nderilemedi (silent): {Email}", emailAddress);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Verification email gÃ¶nderim hatasÄ± (background): {Email}", emailAddress);
                    }
                });

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "DoÄŸrulama kodu email adresinize gÃ¶nderildi.",
                    Email = dto.Email,
                    ExpiryTime = expiryTime
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SendRegistrationCodeAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "KayÄ±t iÅŸleminde hata oluÅŸtu."
                };
            }
        }

        public async Task<AuthResponseDto> VerifyEmailAndRegisterAsync(VerifyEmailAndRegisterDto dto)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() && !u.IsEmailVerified);

                if (user == null)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ± veya email zaten doÄŸrulanmÄ±ÅŸ."
                    };
                }

                if (user.EmailVerificationCode != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "DoÄŸrulama kodu hatalÄ±."
                    };
                }

                if (user.EmailVerificationCodeExpiry < UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "DoÄŸrulama kodunun sÃ¼resi dolmuÅŸ."
                    };
                }

                user.IsEmailVerified = true;
                user.EmailVerificationCode = null;
                user.EmailVerificationCodeExpiry = null;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                var token = GenerateJwtToken(user, null);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    Message = "Email doÄŸrulandÄ±, kayÄ±t tamamlandÄ±."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in VerifyEmailAndRegisterAsync");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "DoÄŸrulama iÅŸleminde hata oluÅŸtu."
                };
            }
        }

        #endregion

        #region Password Reset Methods

        public async Task<SendCodeResponseDto> SendPasswordResetCodeAsync(ForgotPasswordRequestDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                             u.IsActive && u.IsEmailVerified);

                if (user == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresiyle kayÄ±tlÄ± aktif kullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (!string.IsNullOrEmpty(dto.UserType) && user.UserType != dto.UserType)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± tipi uyuÅŸmuyor."
                    };
                }

                if (!string.IsNullOrEmpty(dto.UserType) && dto.UserType == UserRoles.Student)
                {
                    if (string.IsNullOrEmpty(dto.StudentNumber) || user.StudentNumber != dto.StudentNumber)
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Ã–ÄŸrenci numarasÄ± uyuÅŸmuyor."
                        };
                    }
                }

                var resetCode = GenerateVerificationCode();
                var expiryTime = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(3);

                user.PasswordResetToken = resetCode;
                user.PasswordResetTokenExpiry = expiryTime;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                var resetEmailAddress = dto.Email;
                _ = Task.Run(async () =>
                {
                    try
                    {
                        var sent = await _emailService.SendPasswordResetCodeAsync(resetEmailAddress, resetCode);
                        if (!sent)
                            _logger.LogWarning("Password reset email gÃ¶nderilemedi (silent): {Email}", resetEmailAddress);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Password reset email gÃ¶nderim hatasÄ± (background): {Email}", resetEmailAddress);
                    }
                });

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Åifre sÄ±fÄ±rlama kodu email adresinize gÃ¶nderildi.",
                    Email = dto.Email,
                    ExpiryTime = expiryTime
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SendPasswordResetCodeAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Åifre sÄ±fÄ±rlama iÅŸleminde hata oluÅŸtu."
                };
            }
        }

        public async Task<SendCodeResponseDto> VerifyResetCodeAsync(VerifyResetCodeDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                             u.IsActive && u.IsEmailVerified);

                if (user == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "SÄ±fÄ±rlama kodu hatalÄ±."
                    };
                }

                if (user.PasswordResetTokenExpiry < UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "SÄ±fÄ±rlama kodunun sÃ¼resi dolmuÅŸ."
                    };
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Kod doÄŸrulandÄ±. Yeni ÅŸifrenizi belirleyebilirsiniz.",
                    Email = dto.Email
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in VerifyResetCodeAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kod doÄŸrulama iÅŸleminde hata oluÅŸtu."
                };
            }
        }

        public async Task<AuthResponseDto> SetNewPasswordAsync(SetNewPasswordDto dto)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                            u.IsActive && u.IsEmailVerified);

                if (user == null)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "SÄ±fÄ±rlama kodu hatalÄ±."
                    };
                }

                if (user.PasswordResetTokenExpiry < UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "SÄ±fÄ±rlama kodunun sÃ¼resi dolmuÅŸ."
                    };
                }

                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
                user.PasswordResetToken = null;
                user.PasswordResetTokenExpiry = null;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _deviceService.IncrementTokenVersionAsync(user.Id);

                await _context.SaveChangesAsync();

                var token = GenerateJwtToken(user, null);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    Message = "Åifreniz baÅŸarÄ±yla gÃ¼ncellendi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SetNewPasswordAsync");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Åifre gÃ¼ncelleme iÅŸleminde hata oluÅŸtu."
                };
            }
        }

        public async Task<AuthResponseDto> ChangePasswordAsync(int userId, ChangePasswordDto dto)
        {
            try
            {
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                    return new AuthResponseDto { Success = false, Message = "KullanÄ±cÄ± bulunamadÄ±." };

                if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
                    return new AuthResponseDto { Success = false, Message = "Mevcut ÅŸifre hatalÄ±." };

                if (dto.CurrentPassword == dto.NewPassword)
                    return new AuthResponseDto { Success = false, Message = "Yeni ÅŸifre mevcut ÅŸifre ile aynÄ± olamaz." };

                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
                user.ForcePasswordChange = false;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _deviceService.IncrementTokenVersionAsync(userId);
                await _context.SaveChangesAsync();

                _logger.LogInformation("User {UserId} changed password successfully", userId);

                return new AuthResponseDto
                {
                    Success = true,
                    Message = "Åifreniz baÅŸarÄ±yla gÃ¼ncellendi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in ChangePasswordAsync for user {UserId}", userId);
                return new AuthResponseDto { Success = false, Message = "Åifre deÄŸiÅŸtirme sÄ±rasÄ±nda hata oluÅŸtu." };
            }
        }

        #endregion

        #region Legacy Methods (Geriye Uyumluluk)

        public Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto)
        {
            return Task.FromResult(new AuthResponseDto
            {
                Success = false,
                Message = "LÃ¼tfen email doÄŸrulamalÄ± kayÄ±t sistemini kullanÄ±nÄ±z."
            });
        }

        public Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto)
        {
            return Task.FromResult(new ForgotPasswordResponseDto
            {
                Success = false,
                Message = "LÃ¼tfen yeni ÅŸifre sÄ±fÄ±rlama sistemini kullanÄ±nÄ±z."
            });
        }

        public Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto)
        {
            return Task.FromResult(new AuthResponseDto
            {
                Success = false,
                Message = "LÃ¼tfen yeni ÅŸifre sÄ±fÄ±rlama sistemini kullanÄ±nÄ±z."
            });
        }

        #endregion

        #region Device Change Request (Unauthenticated 3-Step Flow)

        public async Task<SendCodeResponseDto> SendDeviceChangeCodeAsync(DeviceChangeSendCodeDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());

                if (user == null || !user.IsActive)
                {
                    return new SendCodeResponseDto
                    {
                        Success = true,
                        Message = "EÄŸer bu e-posta adresine kayÄ±tlÄ± bir hesap varsa, doÄŸrulama kodu gÃ¶nderildi."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Cihaz deÄŸiÅŸiklik talebi sadece Ã¶ÄŸrenciler iÃ§in geÃ§erlidir."
                    };
                }

                if (user.DeviceChangeVerificationCodeExpiry.HasValue &&
                    user.DeviceChangeVerificationCodeExpiry.Value > UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Zaten bir doÄŸrulama kodu gÃ¶nderildi. LÃ¼tfen sÃ¼resinin dolmasÄ±nÄ± bekleyin."
                    };
                }

                var code = GenerateVerificationCode();
                user.DeviceChangeVerificationCode = code;
                user.DeviceChangeVerificationCodeExpiry = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(3);
                user.DeviceChangeVerifiedToken = null;
                user.DeviceChangeVerifiedTokenExpiry = null;

                await _context.SaveChangesAsync();

                await _emailService.SendDeviceChangeVerificationCodeAsync(user.Email, code);

                _logger.LogInformation(
                    "Device change verification code sent to {Email}",
                    user.Email);

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "DoÄŸrulama kodu e-posta adresinize gÃ¶nderildi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending device change code to {Email}", dto.Email);
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kod gÃ¶nderilirken bir hata oluÅŸtu. LÃ¼tfen tekrar deneyin."
                };
            }
        }

        public async Task<DeviceChangeVerifyResponseDto> VerifyDeviceChangeCodeAsync(DeviceChangeVerifyCodeDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());

                if (user == null || !user.IsActive)
                {
                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz doÄŸrulama bilgileri."
                    };
                }

                if (string.IsNullOrEmpty(user.DeviceChangeVerificationCode) ||
                    !user.DeviceChangeVerificationCodeExpiry.HasValue ||
                    user.DeviceChangeVerificationCodeExpiry.Value < UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "DoÄŸrulama kodunun sÃ¼resi dolmuÅŸ. LÃ¼tfen yeni kod isteyin."
                    };
                }

                if (user.DeviceChangeVerificationCode != dto.VerificationCode)
                {
                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz doÄŸrulama kodu."
                    };
                }

                using var rng = System.Security.Cryptography.RandomNumberGenerator.Create();
                var tokenBytes = new byte[64];
                rng.GetBytes(tokenBytes);
                var verifiedToken = Convert.ToBase64String(tokenBytes);

                user.DeviceChangeVerifiedToken = verifiedToken;
                user.DeviceChangeVerifiedTokenExpiry = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(10);
                user.DeviceChangeVerificationCode = null;
                user.DeviceChangeVerificationCodeExpiry = null;

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Device change code verified for {Email}. Verified token issued (10 min expiry).",
                    user.Email);

                var maxRequests = _configuration.GetValue<int>("DeviceSettings:MaxChangeRequestsPerSemester", 3);
                var requestsThisSemester = await _deviceService.GetSemesterChangeRequestCountAsync(user.Id);
                var semester = await _deviceService.GetCurrentSemesterAsync();

                return new DeviceChangeVerifyResponseDto
                {
                    Success = true,
                    Message = "DoÄŸrulama baÅŸarÄ±lÄ±.",
                    VerifiedToken = verifiedToken,
                    Email = user.Email,
                    Quota = new DeviceChangeQuotaDto
                    {
                        RequestsThisSemester = requestsThisSemester,
                        MaxRequestsPerSemester = maxRequests,
                        Remaining = Math.Max(0, maxRequests - requestsThisSemester),
                        CanCreateRequest = requestsThisSemester < maxRequests,
                        CurrentSemesterName = semester != null ? $"{semester.AcademicYear} {semester.Name}" : null,
                    }
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error verifying device change code for {Email}", dto.Email);
                return new DeviceChangeVerifyResponseDto
                {
                    Success = false,
                    Message = "DoÄŸrulama sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        public async Task<DeviceChangeSubmitResponseDto> SubmitDeviceChangeRequestAsync(
            string email, string verifiedToken, string reason, string? documentPath)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

                if (user == null || !user.IsActive)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz istek."
                    };
                }

                if (string.IsNullOrEmpty(user.DeviceChangeVerifiedToken) ||
                    !user.DeviceChangeVerifiedTokenExpiry.HasValue ||
                    user.DeviceChangeVerifiedTokenExpiry.Value < UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "DoÄŸrulama tokeninin sÃ¼resi dolmuÅŸ. LÃ¼tfen baÅŸtan baÅŸlayÄ±n."
                    };
                }

                if (user.DeviceChangeVerifiedToken != verifiedToken)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz doÄŸrulama tokeni."
                    };
                }

                var hasPending = await _context.Set<DeviceChangeRequest>()
                    .AnyAsync(r => r.UserId == user.Id && r.Status == DeviceChangeStatus.Pending);

                if (hasPending)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Zaten bekleyen bir cihaz deÄŸiÅŸiklik talebiniz var. LÃ¼tfen sonucunu bekleyin."
                    };
                }

                var request = new DeviceChangeRequest
                {
                    UserId = user.Id,
                    OldDeviceHash = null,
                    NewDeviceHash = null,
                    Reason = reason,
                    DocumentPath = documentPath,
                    Status = DeviceChangeStatus.Pending,
                    RequestedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };

                _context.Set<DeviceChangeRequest>().Add(request);

                user.DeviceChangeVerifiedToken = null;
                user.DeviceChangeVerifiedTokenExpiry = null;

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Device change request created. RequestId: {RequestId}, UserId: {UserId}",
                    request.Id, user.Id);

                return new DeviceChangeSubmitResponseDto
                {
                    Success = true,
                    Message = "Cihaz deÄŸiÅŸiklik talebiniz baÅŸarÄ±yla oluÅŸturuldu. YÃ¶neticiniz onayladÄ±ÄŸÄ±nda e-posta ile bilgilendirileceksiniz.",
                    RequestId = request.Id
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error submitting device change request for {Email}", email);
                return new DeviceChangeSubmitResponseDto
                {
                    Success = false,
                    Message = "Talep oluÅŸturulurken bir hata oluÅŸtu."
                };
            }
        }

        #endregion

        #region Helper Methods

        private string GenerateVerificationCode()
        {
            using var rng = System.Security.Cryptography.RandomNumberGenerator.Create();
            var bytes = new byte[4];
            rng.GetBytes(bytes);
            var randomNumber = BitConverter.ToUInt32(bytes, 0);
            var code = (randomNumber % 900000) + 100000;
            return code.ToString();
        }

        private UserDto MapToUserDto(User user)
        {
            return new UserDto
            {
                Id = user.Id,
                Email = user.Email,
                FirstName = user.FirstName,
                LastName = user.LastName,
                UserType = user.UserType,
                StudentNumber = user.StudentNumber,
                IsEmailVerified = user.IsEmailVerified,
                FacultyId = user.FacultyId,
                FacultyName = user.Faculty?.Name,
                DepartmentId = user.DepartmentId,
                DepartmentName = user.Department?.Name,
                ProfilePhotoUpdatedAt = user.ProfilePhotoUpdatedAt
            };
        }

        #endregion

        #region Backup Code Login

        public async Task<AuthResponseWithDeviceDto> LoginWithBackupCodeAsync(
            BackupCodeLoginDto dto, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());

                if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginFailed,
                        null,
                        $"Backup code login: Email/ÅŸifre hatalÄ± â€” {dto.Email}",
                        ipAddress, userAgent, "/api/auth/login-with-backup-code",
                        false, "Email veya ÅŸifre hatalÄ±");

                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email veya ÅŸifre hatalÄ±."
                    };
                }

                if (!user.IsEmailVerified)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email adresiniz henÃ¼z doÄŸrulanmamÄ±ÅŸ."
                    };
                }

                if (!user.IsActive)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "HesabÄ±nÄ±z aktif deÄŸil. Sistem yÃ¶neticisi ile iletiÅŸime geÃ§in."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Yedek kod ile giriÅŸ sadece Ã¶ÄŸrenci hesaplarÄ± iÃ§in geÃ§erlidir."
                    };
                }

                if (!string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var dpopConflict = await _deviceService.GetActiveDeviceByDPoPThumbprintAsync(dpopKeyThumbprint);
                    if (dpopConflict != null && dpopConflict.UserId != user.Id)
                    {
                        await _deviceService.LogAuditAsync(
                            AuditActions.LoginFailed, user.Id,
                            $"Backup code login engellendi â€” DPoP cross-user conflict (dpopOwner={dpopConflict.UserId})",
                            ipAddress, userAgent, "/api/auth/login-with-backup-code",
                            false, "Cross-user DPoP conflict");

                        return new AuthResponseWithDeviceDto
                        {
                            Success = false,
                            DeviceConflict = true,
                            Message = "Bu cihaz baÅŸka bir kullanÄ±cÄ±ya kayÄ±tlÄ±. LÃ¼tfen kendi cihazÄ±nÄ±zdan tekrar deneyin veya cihaz deÄŸiÅŸiklik talebi yapÄ±n.",
                        };
                    }
                }

                var normalizedCode = dto.BackupCode.ToUpperInvariant().Trim();
                var activeCodes = await _context.BackupCodes
                    .Where(b => b.UserId == user.Id && b.UsedAt == null)
                    .ToListAsync();

                const int TargetIterations = 10;
                const string DummyBcryptHash = "$2a$11$abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTU";

                BackupCode? match = null;
                for (int i = 0; i < TargetIterations; i++)
                {
                    var hashToCheck = i < activeCodes.Count ? activeCodes[i].CodeHash : DummyBcryptHash;
                    bool isValid;
                    try
                    {
                        isValid = BCrypt.Net.BCrypt.Verify(normalizedCode, hashToCheck);
                    }
                    catch
                    {
                        isValid = false;
                    }

                    if (isValid && i < activeCodes.Count && match == null)
                    {
                        match = activeCodes[i];
                    }
                }

                if (match == null)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.BackupCodeInvalid,
                        user.Id,
                        null,
                        ipAddress, userAgent, "/api/auth/login-with-backup-code",
                        false, "Yedek kod eÅŸleÅŸmedi");

                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Yedek kod geÃ§ersiz veya zaten kullanÄ±lmÄ±ÅŸ."
                    };
                }

                match.UsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                match.UsedFromIp = ipAddress;
                var remaining = activeCodes.Count - 1;

                var mode = string.Equals(dto.Mode, "rebind", StringComparison.OrdinalIgnoreCase) ? "rebind" : "temp";

                if (mode == "temp")
                {
                    await _context.SaveChangesAsync();

                    var tempToken = GenerateJwtToken(user, null, dpopKeyThumbprint);

                    await _deviceService.LogAuditAsync(
                        AuditActions.BackupCodeLogin,
                        user.Id,
                        System.Text.Json.JsonSerializer.Serialize(new { codeId = match.Id, prefix = match.CodePrefix, remaining, mode = "temp" }),
                        ipAddress, userAgent, "/api/auth/login-with-backup-code", true);

                    return new AuthResponseWithDeviceDto
                    {
                        Success = true,
                        Message = "Tek seferlik giriÅŸ yapÄ±ldÄ±. JWT 1 saat geÃ§erli olacak.",
                        Token = tempToken,
                        User = MapToUserDto(user),
                        RemainingBackupCodes = remaining,
                        BackupCodeLowWarning = remaining <= 2
                    };
                }

                var oldCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.UserId == user.Id && c.IsActive)
                    .ToListAsync();
                var revokedIds = new List<int>();
                foreach (var cred in oldCredentials)
                {
                    cred.IsActive = false;
                    revokedIds.Add(cred.Id);
                }

                user.TokenVersion += 1;

                await _context.SaveChangesAsync();

                if (revokedIds.Count > 0)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.WebAuthnCredentialsRevokedViaBackup,
                        user.Id,
                        System.Text.Json.JsonSerializer.Serialize(new { revokedCredentialIds = revokedIds }),
                        ipAddress, userAgent, "/api/auth/login-with-backup-code", true);
                }

                var platform = ParsePlatform(dto.Platform);
                var regOptions = await _webAuthnService.GetRegistrationOptionsForLoginAsync(
                    user.Id, user.Email, ipAddress, userAgent, platform);

                if (!regOptions.Success)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = regOptions.Message ?? "Yeni cihaz kaydÄ± baÅŸlatÄ±lamadÄ±."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.BackupCodeLogin,
                    user.Id,
                    System.Text.Json.JsonSerializer.Serialize(new { codeId = match.Id, prefix = match.CodePrefix, remaining, mode = "rebind" }),
                    ipAddress, userAgent, "/api/auth/login-with-backup-code", true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    Message = "Yedek kod doÄŸrulandÄ±. Yeni cihazÄ±nÄ±zÄ± kaydedin.",
                    WebAuthnRequired = true,
                    WebAuthnRegistered = false,
                    RegistrationOptionsJson = regOptions.OptionsJson,
                    User = MapToUserDto(user),
                    RemainingBackupCodes = remaining,
                    BackupCodeLowWarning = remaining <= 2,
                    RequireDeviceChange = true,
                    DeviceBindingRequired = true,
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Backup code login error for {Email}", dto.Email);
                return new AuthResponseWithDeviceDto
                {
                    Success = false,
                    Message = "Bir hata oluÅŸtu. LÃ¼tfen tekrar deneyin."
                };
            }
        }

        private static DevicePlatform ParsePlatform(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return DevicePlatform.Web;
            return value.Trim().ToLowerInvariant() switch
            {
                "mobile" or "android" or "ios" => DevicePlatform.Mobile,
                "mobileweb" => DevicePlatform.MobileWeb,
                _ => DevicePlatform.Web,
            };
        }

        #endregion
    }
}
