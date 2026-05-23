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
            else browser = "Tarayıcı";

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
                var since = DateTime.UtcNow.AddHours(-1);
                var threatCounts = await _context.ThreatEvents
                    .Where(t => t.DeviceFingerprintHash == device.DeviceHash && t.CreatedAt >= since)
                    .GroupBy(t => t.Severity)
                    .Select(g => new { Severity = g.Key, Count = g.Count() })
                    .ToListAsync();
                signals.RecentBlockThreats = threatCounts.FirstOrDefault(x => x.Severity == "block")?.Count ?? 0;
                signals.RecentWarnThreats = threatCounts.FirstOrDefault(x => x.Severity == "warn")?.Count ?? 0;
            }

            var since24 = DateTime.UtcNow.AddHours(-24);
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
                        "Email veya şifre hatalı");

                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email veya şifre hatalı."
                    };
                }

                if (!user.IsEmailVerified)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email adresiniz henüz doğrulanmamış. Lütfen email doğrulamasını tamamlayın."
                    };
                }

                if (!user.IsActive)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Hesabınız aktif değil. Sistem yöneticisi ile iletişime geçin."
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
                    Message = "Bir hata oluştu. Lütfen tekrar deneyin."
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
                        $"Mobil giriş engellendi — DPoP proof header'ı eksik (platform: {clientPlatform})",
                        ipAddress, userAgent, "/api/auth/login", false,
                        "DPoP proof header eksik");
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Cihaz güvenlik doğrulaması yapılamadı. " +
                                  "Lütfen sırasıyla deneyin: " +
                                  "1) Uygulamayı tamamen kapatıp yeniden açın, " +
                                  "2) Telefonu yeniden başlatın, " +
                                  "3) Uygulamanın güncel sürümünü yükleyin. " +
                                  "Sorun devam ederse 'Cihaz Değişiklik Talebi' yapın.",
                    };
                }

                var dpopConflict = await _deviceService.GetActiveDeviceByDPoPThumbprintAsync(dpopKeyThumbprint);
                if (dpopConflict != null && dpopConflict.UserId != user.Id)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginFailed, user.Id,
                        $"Mobil giriş engellendi — DPoP thumbprint başka kullanıcıya (#{dpopConflict.UserId}) bağlı",
                        ipAddress, userAgent, "/api/auth/login", false);
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        DeviceConflict = true,
                        Message = "Bu cihaz başka bir kullanıcıya kayıtlı. Cihaz değişiklik talebi oluşturmanız gerekiyor.",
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
                            Message = options.Message ?? "WebAuthn doğrulama başlatılamadı."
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
                        Message = "Biyometrik doğrulama gerekli.",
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
                        legacyDevice.LastUsedAt = DateTime.UtcNow;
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
                            Message = $"Güvenlik kontrolü başarısız: {string.Join(", ", risk.Reasons)}",
                            RiskScore = risk.Score, RiskAction = risk.ActionString, RiskReasons = risk.Reasons,
                        };
                    }

                    var legacyToken = GenerateJwtToken(user, null, dpopKeyThumbprint);
                    await _deviceService.LogAuditAsync(
                        AuditActions.LoginSuccess, user.Id,
                        $"Mobil giriş (legacy StudentDevice) — platform: {clientPlatform}",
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
                        Message = "Giriş başarılı"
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
                        $"Mobile DEV bypass — WebAuthn skip, JWT issued (platform: {clientPlatform})",
                        ipAddress, userAgent, "/api/auth/login", true);

                    _logger.LogWarning(
                        "Mobile dev bind — WebAuthn skip, JWT döndürüldü userId={UserId}. " +
                        "Production'da Security:AllowMobileBindWithoutWebAuthn=false olmalı.",
                        user.Id);

                    return new AuthResponseWithDeviceDto
                    {
                        Success = true,
                        Token = devToken,
                        User = MapToUserDto(user),
                        ForcePasswordChange = user.ForcePasswordChange,
                        DeviceSecurityLevel = "software",
                        Message = "Giriş başarılı (geliştirme modu — WebAuthn atlandı)"
                    };
                }

                var regOptions = await _webAuthnService.GetRegistrationOptionsForLoginAsync(
                    user.Id, user.Email, ipAddress, userAgent, DevicePlatform.Mobile);

                if (!regOptions.Success)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = regOptions.Message ?? "WebAuthn kayıt başlatılamadı."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess, user.Id,
                    $"Mobil WebAuthn kayıt gerekli (platform: {clientPlatform})",
                    ipAddress, userAgent, "/api/auth/login", true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    WebAuthnRequired = true,
                    WebAuthnRegistered = false,
                    Message = "Cihaz kaydı gerekli. Biyometrik kimliğinizi kaydedin.",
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
                        Message = options.Message ?? "WebAuthn doğrulama başlatılamadı."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    user.Id,
                    $"WebAuthn assertion gerekli — credential mevcut ({PlatformDetector.GetDisplayName(webPlatform)})",
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    WebAuthnRequired = true,
                    WebAuthnRegistered = true,
                    Message = "Biyometrik doğrulama gerekli.",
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
                        Message = options.Message ?? "WebAuthn kayıt başlatılamadı."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    user.Id,
                    "WebAuthn registration gerekli — credential yok",
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    WebAuthnRequired = true,
                    WebAuthnRegistered = false,
                    Message = "Cihaz kaydı gerekli. Biyometrik kimliğinizi kaydedin.",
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
                Expires = DateTime.UtcNow.AddMinutes(expiryMinutes),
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
                return new AuthResponseDto { Success = false, Message = "Kullanıcı bulunamadı" };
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
                        "Bind-device reddedildi — hesabın zaten aktif mobil cihazı var",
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
                                _logger.LogWarning(ex, "Push notification (new device prompt) gönderilemedi userId={UserId}", userId);
                            }
                        });
                    }

                    return new AuthResponseDto
                    {
                        Success = false,
                        RequireDeviceChange = true,
                        Message = "Bu hesabın zaten aktif bir mobil cihazı var. Yeni cihaza geçmek için cihaz değişiklik talebi yapmalısınız."
                    };
                }

                await _deviceService.RegisterDeviceAsync(
                    userId, fingerprint, deviceName, userAgent, ipAddress, dpopKeyThumbprint, isHardwareBacked, securityLevel,
                    DevicePlatform.Mobile, deviceModel, osVersion, brand);

                await _deviceService.LogAuditAsync(
                    AuditActions.LoginSuccess,
                    userId,
                    $"Mobil cihaz kaydı tamamlandı (hardware-backed: {isHardwareBacked == true}, level: {securityLevel ?? "unknown"})",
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
                    Message = "Cihaz başarıyla kaydedildi"
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Device binding error for user {UserId}", userId);
                return new AuthResponseDto { Success = false, Message = "Cihaz kaydı başarısız" };
            }
        }

        internal string GenerateTempToken(int userId, string? dpopKeyThumbprint = null)
        {
            if (string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                throw new InvalidOperationException(
                    "STRICT: TempToken üretmek için DPoP key thumbprint zorunlu. " +
                    "Mobile login akışında DPoP proof header'ı ile gelmiş olmalı.");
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
                Expires = DateTime.UtcNow.AddMinutes(5),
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
                        Message = "Sadece @ozal.edu.tr uzantılı email adresleri ile kayıt olunabilir."
                    };
                }

                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified && u.IsActive))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten kayıtlı ve doğrulanmış."
                    };
                }

                if (dto.UserType == "Student" && !string.IsNullOrEmpty(dto.StudentNumber))
                {
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified && u.IsActive))
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Bu öğrenci numarası zaten kullanımda."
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
                            Message = "Geçersiz fakülte veya bölüm seçimi."
                        };
                    }
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Email ve bilgiler kullanılabilir.",
                    Email = dto.Email
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in CheckRegistrationAvailabilityAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kontrol işleminde hata oluştu."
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
                        Message = "Sadece @ozal.edu.tr uzantılı email adresleri ile kayıt olunabilir."
                    };
                }

                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified && u.IsActive))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten kayıtlı ve doğrulanmış."
                    };
                }

                if (dto.UserType == "Student" && !string.IsNullOrEmpty(dto.StudentNumber))
                {
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified && u.IsActive))
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Bu öğrenci numarası zaten kullanımda."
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
                        Message = "Geçersiz fakülte veya bölüm seçimi."
                    };
                }

                var verificationCode = GenerateVerificationCode();
                var expiryTime = DateTime.UtcNow.AddMinutes(3);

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
                    unverifiedUser.UpdatedDate = DateTime.UtcNow;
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
                        CreatedDate = DateTime.UtcNow,
                        UpdatedDate = DateTime.UtcNow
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
                            _logger.LogWarning("Verification email gönderilemedi (silent): {Email}", emailAddress);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Verification email gönderim hatası (background): {Email}", emailAddress);
                    }
                });

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Doğrulama kodu email adresinize gönderildi.",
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
                    Message = "Kayıt işleminde hata oluştu."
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
                        Message = "Kullanıcı bulunamadı veya email zaten doğrulanmış."
                    };
                }

                if (user.EmailVerificationCode != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodu hatalı."
                    };
                }

                if (user.EmailVerificationCodeExpiry < DateTime.UtcNow)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodunun süresi dolmuş."
                    };
                }

                user.IsEmailVerified = true;
                user.EmailVerificationCode = null;
                user.EmailVerificationCodeExpiry = null;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                var token = GenerateJwtToken(user, null);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    Message = "Email doğrulandı, kayıt tamamlandı."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in VerifyEmailAndRegisterAsync");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Doğrulama işleminde hata oluştu."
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
                        Message = "Bu email adresiyle kayıtlı aktif kullanıcı bulunamadı."
                    };
                }

                if (!string.IsNullOrEmpty(dto.UserType) && user.UserType != dto.UserType)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı tipi uyuşmuyor."
                    };
                }

                if (!string.IsNullOrEmpty(dto.UserType) && dto.UserType == UserRoles.Student)
                {
                    if (string.IsNullOrEmpty(dto.StudentNumber) || user.StudentNumber != dto.StudentNumber)
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Öğrenci numarası uyuşmuyor."
                        };
                    }
                }

                var resetCode = GenerateVerificationCode();
                var expiryTime = DateTime.UtcNow.AddMinutes(3);

                user.PasswordResetToken = resetCode;
                user.PasswordResetTokenExpiry = expiryTime;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                var resetEmailAddress = dto.Email;
                _ = Task.Run(async () =>
                {
                    try
                    {
                        var sent = await _emailService.SendPasswordResetCodeAsync(resetEmailAddress, resetCode);
                        if (!sent)
                            _logger.LogWarning("Password reset email gönderilemedi (silent): {Email}", resetEmailAddress);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Password reset email gönderim hatası (background): {Email}", resetEmailAddress);
                    }
                });

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Şifre sıfırlama kodu email adresinize gönderildi.",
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
                    Message = "Şifre sıfırlama işleminde hata oluştu."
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
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodu hatalı."
                    };
                }

                if (user.PasswordResetTokenExpiry < DateTime.UtcNow)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodunun süresi dolmuş."
                    };
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Kod doğrulandı. Yeni şifrenizi belirleyebilirsiniz.",
                    Email = dto.Email
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in VerifyResetCodeAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kod doğrulama işleminde hata oluştu."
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
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodu hatalı."
                    };
                }

                if (user.PasswordResetTokenExpiry < DateTime.UtcNow)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodunun süresi dolmuş."
                    };
                }

                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
                user.PasswordResetToken = null;
                user.PasswordResetTokenExpiry = null;
                user.UpdatedDate = DateTime.UtcNow;

                await _deviceService.IncrementTokenVersionAsync(user.Id);

                await _context.SaveChangesAsync();

                var token = GenerateJwtToken(user, null);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    Message = "Şifreniz başarıyla güncellendi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SetNewPasswordAsync");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Şifre güncelleme işleminde hata oluştu."
                };
            }
        }

        public async Task<AuthResponseDto> ChangePasswordAsync(int userId, ChangePasswordDto dto)
        {
            try
            {
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                    return new AuthResponseDto { Success = false, Message = "Kullanıcı bulunamadı." };

                if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
                    return new AuthResponseDto { Success = false, Message = "Mevcut şifre hatalı." };

                if (dto.CurrentPassword == dto.NewPassword)
                    return new AuthResponseDto { Success = false, Message = "Yeni şifre mevcut şifre ile aynı olamaz." };

                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
                user.ForcePasswordChange = false;
                user.UpdatedDate = DateTime.UtcNow;

                await _deviceService.IncrementTokenVersionAsync(userId);
                await _context.SaveChangesAsync();

                _logger.LogInformation("User {UserId} changed password successfully", userId);

                return new AuthResponseDto
                {
                    Success = true,
                    Message = "Şifreniz başarıyla güncellendi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in ChangePasswordAsync for user {UserId}", userId);
                return new AuthResponseDto { Success = false, Message = "Şifre değiştirme sırasında hata oluştu." };
            }
        }

        #endregion

        #region Legacy Methods (Geriye Uyumluluk)

        public Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto)
        {
            return Task.FromResult(new AuthResponseDto
            {
                Success = false,
                Message = "Lütfen email doğrulamalı kayıt sistemini kullanınız."
            });
        }

        public Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto)
        {
            return Task.FromResult(new ForgotPasswordResponseDto
            {
                Success = false,
                Message = "Lütfen yeni şifre sıfırlama sistemini kullanınız."
            });
        }

        public Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto)
        {
            return Task.FromResult(new AuthResponseDto
            {
                Success = false,
                Message = "Lütfen yeni şifre sıfırlama sistemini kullanınız."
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
                        Message = "Eğer bu e-posta adresine kayıtlı bir hesap varsa, doğrulama kodu gönderildi."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Cihaz değişiklik talebi sadece öğrenciler için geçerlidir."
                    };
                }

                if (user.DeviceChangeVerificationCodeExpiry.HasValue &&
                    user.DeviceChangeVerificationCodeExpiry.Value > DateTime.UtcNow)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Zaten bir doğrulama kodu gönderildi. Lütfen süresinin dolmasını bekleyin."
                    };
                }

                var code = GenerateVerificationCode();
                user.DeviceChangeVerificationCode = code;
                user.DeviceChangeVerificationCodeExpiry = DateTime.UtcNow.AddMinutes(3);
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
                    Message = "Doğrulama kodu e-posta adresinize gönderildi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending device change code to {Email}", dto.Email);
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kod gönderilirken bir hata oluştu. Lütfen tekrar deneyin."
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
                        Message = "Geçersiz doğrulama bilgileri."
                    };
                }

                if (string.IsNullOrEmpty(user.DeviceChangeVerificationCode) ||
                    !user.DeviceChangeVerificationCodeExpiry.HasValue ||
                    user.DeviceChangeVerificationCodeExpiry.Value < DateTime.UtcNow)
                {
                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodunun süresi dolmuş. Lütfen yeni kod isteyin."
                    };
                }

                if (user.DeviceChangeVerificationCode != dto.VerificationCode)
                {
                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "Geçersiz doğrulama kodu."
                    };
                }

                using var rng = System.Security.Cryptography.RandomNumberGenerator.Create();
                var tokenBytes = new byte[64];
                rng.GetBytes(tokenBytes);
                var verifiedToken = Convert.ToBase64String(tokenBytes);

                user.DeviceChangeVerifiedToken = verifiedToken;
                user.DeviceChangeVerifiedTokenExpiry = DateTime.UtcNow.AddMinutes(10);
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
                    Message = "Doğrulama başarılı.",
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
                    Message = "Doğrulama sırasında bir hata oluştu."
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
                        Message = "Geçersiz istek."
                    };
                }

                if (string.IsNullOrEmpty(user.DeviceChangeVerifiedToken) ||
                    !user.DeviceChangeVerifiedTokenExpiry.HasValue ||
                    user.DeviceChangeVerifiedTokenExpiry.Value < DateTime.UtcNow)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama tokeninin süresi dolmuş. Lütfen baştan başlayın."
                    };
                }

                if (user.DeviceChangeVerifiedToken != verifiedToken)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Geçersiz doğrulama tokeni."
                    };
                }

                var hasPending = await _context.Set<DeviceChangeRequest>()
                    .AnyAsync(r => r.UserId == user.Id && r.Status == DeviceChangeStatus.Pending);

                if (hasPending)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Zaten bekleyen bir cihaz değişiklik talebiniz var. Lütfen sonucunu bekleyin."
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
                    RequestedAt = DateTime.UtcNow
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
                    Message = "Cihaz değişiklik talebiniz başarıyla oluşturuldu. Yöneticiniz onayladığında e-posta ile bilgilendirileceksiniz.",
                    RequestId = request.Id
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error submitting device change request for {Email}", email);
                return new DeviceChangeSubmitResponseDto
                {
                    Success = false,
                    Message = "Talep oluşturulurken bir hata oluştu."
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
                        $"Backup code login: Email/şifre hatalı — {dto.Email}",
                        ipAddress, userAgent, "/api/auth/login-with-backup-code",
                        false, "Email veya şifre hatalı");

                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email veya şifre hatalı."
                    };
                }

                if (!user.IsEmailVerified)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Email adresiniz henüz doğrulanmamış."
                    };
                }

                if (!user.IsActive)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Hesabınız aktif değil. Sistem yöneticisi ile iletişime geçin."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Yedek kod ile giriş sadece öğrenci hesapları için geçerlidir."
                    };
                }

                if (!string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var dpopConflict = await _deviceService.GetActiveDeviceByDPoPThumbprintAsync(dpopKeyThumbprint);
                    if (dpopConflict != null && dpopConflict.UserId != user.Id)
                    {
                        await _deviceService.LogAuditAsync(
                            AuditActions.LoginFailed, user.Id,
                            $"Backup code login engellendi — DPoP cross-user conflict (dpopOwner={dpopConflict.UserId})",
                            ipAddress, userAgent, "/api/auth/login-with-backup-code",
                            false, "Cross-user DPoP conflict");

                        return new AuthResponseWithDeviceDto
                        {
                            Success = false,
                            DeviceConflict = true,
                            Message = "Bu cihaz başka bir kullanıcıya kayıtlı. Lütfen kendi cihazınızdan tekrar deneyin veya cihaz değişiklik talebi yapın.",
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
                        false, "Yedek kod eşleşmedi");

                    return new AuthResponseWithDeviceDto
                    {
                        Success = false,
                        Message = "Yedek kod geçersiz veya zaten kullanılmış."
                    };
                }

                match.UsedAt = DateTime.UtcNow;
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
                        Message = "Tek seferlik giriş yapıldı. JWT 1 saat geçerli olacak.",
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
                        Message = regOptions.Message ?? "Yeni cihaz kaydı başlatılamadı."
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
                    Message = "Yedek kod doğrulandı. Yeni cihazınızı kaydedin.",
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
                    Message = "Bir hata oluştu. Lütfen tekrar deneyin."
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
