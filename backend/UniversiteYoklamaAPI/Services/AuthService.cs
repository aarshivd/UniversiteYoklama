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
        private readonly ILogger<AuthService> _logger;

        public AuthService(
            ApplicationDbContext context,
            IConfiguration configuration,
            IEmailService emailService,
            IDeviceService deviceService,
            ILogger<AuthService> logger)
        {
            _context = context;
            _configuration = configuration;
            _emailService = emailService;
            _deviceService = deviceService;
            _logger = logger;
        }

        #region Device-Aware Login (YENİ)

        /// <summary>
        /// Cihaz bilgisi ile login - Öğrenciler için cihaz kontrolü yapar
        /// </summary>
        public async Task<AuthResponseWithDeviceDto> LoginWithDeviceAsync(LoginWithDeviceDto loginDto, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == loginDto.Email.ToLower());

                // Temel doğrulama kontrolleri
                if (user == null || !BCrypt.Net.BCrypt.Verify(loginDto.Password, user.PasswordHash))
                {
                    // Audit log - başarısız giriş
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

                // ÖĞRENCİ İÇİN CİHAZ KONTROLÜ
                if (user.UserType == UserRoles.Student)
                {
                    return await HandleStudentLoginAsync(user, loginDto, ipAddress, userAgent);
                }

                // DİĞER ROLLER İÇİN NORMAL LOGIN (cihaz kontrolü yok)
                var token = GenerateJwtToken(user, null);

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
                    User = MapToUserDto(user)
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

        /// <summary>
        /// Öğrenci login işlemi - Cihaz binding kontrolü
        /// </summary>
        private async Task<AuthResponseWithDeviceDto> HandleStudentLoginAsync(
            User user, 
            LoginWithDeviceDto loginDto, 
            string? ipAddress, 
            string? userAgent)
        {
            // Öğrenci için fingerprint zorunlu
            if (string.IsNullOrWhiteSpace(loginDto.DeviceFingerprint))
            {
                return new AuthResponseWithDeviceDto
                {
                    Success = false,
                    Message = "Cihaz bilgisi gereklidir. Lütfen tarayıcınızda JavaScript'in etkin olduğundan emin olun.",
                    ErrorCode = DeviceErrorCodes.DeviceRequired
                };
            }

            var activeDevice = await _deviceService.GetActiveDeviceAsync(user.Id);

            // DURUM 1: İlk login - cihaz kaydı yok
            if (activeDevice == null)
            {
                _logger.LogInformation("First device registration for student {UserId}", user.Id);

                var newDevice = await _deviceService.RegisterDeviceAsync(
                    user.Id,
                    loginDto.DeviceFingerprint,
                    loginDto.DeviceName,
                    userAgent,
                    ipAddress);

                var deviceHash = _deviceService.HashFingerprint(loginDto.DeviceFingerprint);
                var token = GenerateJwtToken(user, deviceHash);

                await _deviceService.LogAuditAsync(
                    AuditActions.DeviceLoginSuccess,
                    user.Id,
                    "İlk cihaz kaydı yapıldı",
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true,
                    null,
                    deviceHash);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    Message = "Giriş başarılı. Cihazınız kayıt edildi."
                };
            }

            // DURUM 2: Aynı cihazdan login
            if (_deviceService.VerifyDeviceHash(loginDto.DeviceFingerprint, activeDevice.DeviceHash))
            {
                // WebAuthn credential var mı kontrol et
                var hasWebAuthn = await _context.WebAuthnCredentials
                    .AnyAsync(c => c.UserId == user.Id && c.IsActive);

                // WebAuthn credential varsa, biyometrik doğrulama gerekli
                if (hasWebAuthn)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.DeviceLoginSuccess,
                        user.Id,
                        "WebAuthn doğrulama gerekli - fingerprint eşleşti",
                        ipAddress,
                        userAgent,
                        "/api/auth/login",
                        true,
                        null,
                        activeDevice.DeviceHash);

                    return new AuthResponseWithDeviceDto
                    {
                        Success = true,
                        Message = "Biyometrik doğrulama gerekiyor.",
                        WebAuthnRequired = true,
                        WebAuthnRegistered = true,
                        User = MapToUserDto(user)
                        // Token YOK - WebAuthn tamamlandıktan sonra verilecek
                    };
                }

                // WebAuthn yoksa mevcut fingerprint-only akış
                await _deviceService.UpdateLastUsedAsync(activeDevice.Id);

                var token = GenerateJwtToken(user, activeDevice.DeviceHash);

                await _deviceService.LogAuditAsync(
                    AuditActions.DeviceLoginSuccess,
                    user.Id,
                    null,
                    ipAddress,
                    userAgent,
                    "/api/auth/login",
                    true,
                    null,
                    activeDevice.DeviceHash);

                return new AuthResponseWithDeviceDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user),
                    WebAuthnRegistered = false
                };
            }

            // DURUM 3: FARKLI CİHAZ - DEVICE MISMATCH!
            _logger.LogWarning("Device mismatch for student {UserId} from IP {IpAddress}", user.Id, ipAddress);

            var newDeviceHash = _deviceService.HashFingerprint(loginDto.DeviceFingerprint);

            // Audit log - cihaz uyuşmazlığı
            await _deviceService.LogAuditAsync(
                AuditActions.DeviceMismatch,
                user.Id,
                $"Beklenen cihaz hash suffix: ...{activeDevice.DeviceHash.Substring(Math.Max(0, activeDevice.DeviceHash.Length - 8))}",
                ipAddress,
                userAgent,
                "/api/auth/login",
                false,
                "Cihaz uyuşmazlığı",
                newDeviceHash);

            // Bekleyen cihaz değişiklik talebi var mı kontrol et
            var pendingRequest = await _deviceService.GetPendingChangeRequestAsync(user.Id);

            // Rate limit kontrolü
            var canCreateRequest = await _deviceService.CanCreateChangeRequestAsync(user.Id);

            return new AuthResponseWithDeviceDto
            {
                Success = false,
                Message = "Bu cihazdan giriş yapamazsınız. Sistemde kayıtlı cihazınızdan giriş yapmalı veya cihaz değişiklik talebinde bulunmalısınız.",
                ErrorCode = DeviceErrorCodes.DeviceMismatch,
                DeviceChangeAllowed = canCreateRequest,
                HasPendingDeviceChangeRequest = pendingRequest != null,
                PendingDeviceChangeRequestId = pendingRequest?.Id
            };
        }

        #endregion

        #region Legacy Login (Geriye Uyumluluk)

        /// <summary>
        /// Eski login metodu - geriye uyumluluk için (cihaz desteği olmadan)
        /// Öğrenciler için artık deviceFingerprint zorunlu olacağından bu metod sadece Teacher/Admin için kullanılabilir
        /// </summary>
        public async Task<AuthResponseDto> LoginAsync(LoginDto loginDto)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == loginDto.Email.ToLower());

                if (user == null || !BCrypt.Net.BCrypt.Verify(loginDto.Password, user.PasswordHash))
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Email veya şifre hatalı."
                    };
                }

                if (!user.IsEmailVerified)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Email adresiniz henüz doğrulanmamış. Lütfen email doğrulamasını tamamlayın."
                    };
                }

                if (!user.IsActive)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Hesabınız aktif değil. Sistem yöneticisi ile iletişime geçin."
                    };
                }

                // Öğrenci için uyarı - yeni login endpoint'ini kullanmalı
                if (user.UserType == UserRoles.Student)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Öğrenci girişi için cihaz doğrulaması gereklidir. Lütfen güncel uygulamayı kullanın."
                    };
                }

                var token = GenerateJwtToken(user, null);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = MapToUserDto(user)
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login error");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Bir hata oluştu. Lütfen tekrar deneyin."
                };
            }
        }

        #endregion

        #region JWT Token Generation

        /// <summary>
        /// JWT token oluşturur
        /// deviceHash: Öğrenciler için cihaz hash değeri (diğer roller için null)
        /// </summary>
        private string GenerateJwtToken(User user, string? deviceHash)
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
                new Claim("tokenVersion", user.TokenVersion.ToString()) // Token revocation için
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

            // Öğrenciler için cihaz hash claim'i
            if (!string.IsNullOrEmpty(deviceHash))
            {
                claims.Add(new Claim("deviceHash", deviceHash));
            }

            // ✅ SECURITY FIX: Use ExpiryMinutes from configuration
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

        #endregion

        #region Registration Methods

        public async Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto)
        {
            try
            {
                // Email domain kontrolü - Sadece @ozal.edu.tr
                if (!dto.Email.ToLower().EndsWith("@ozal.edu.tr"))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sadece @ozal.edu.tr uzantılı email adresleri ile kayıt olunabilir."
                    };
                }

                // Email kontrolü
                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten kayıtlı ve doğrulanmış."
                    };
                }

                // Öğrenci numarası kontrolü
                if (dto.UserType == "Student" && !string.IsNullOrEmpty(dto.StudentNumber))
                {
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified))
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Bu öğrenci numarası zaten kullanımda."
                        };
                    }
                }

                // Fakülte ve Bölüm kontrolü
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

                // Doğrulama kodu oluştur
                var verificationCode = GenerateVerificationCode();
                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                var expiryTime = DateTime.UtcNow.AddMinutes(3);

                // Mevcut kayıtsız kullanıcıyı bul veya yeni oluştur
                var unverifiedUser = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() && !u.IsEmailVerified);

                if (unverifiedUser != null)
                {
                    // Mevcut kullanıcıyı güncelle
                    unverifiedUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
                    unverifiedUser.FirstName = dto.FirstName;
                    unverifiedUser.LastName = dto.LastName;
                    unverifiedUser.UserType = dto.UserType;
                    unverifiedUser.StudentNumber = dto.StudentNumber;
                    unverifiedUser.FacultyId = dto.FacultyId;
                    unverifiedUser.DepartmentId = dto.DepartmentId;
                    unverifiedUser.EmailVerificationCode = verificationCode;
                    unverifiedUser.EmailVerificationCodeExpiry = expiryTime;
                    // ✅ FIX: Use DateTime.UtcNow for timezone safety
                    unverifiedUser.UpdatedDate = DateTime.UtcNow;
                }
                else
                {
                    // Yeni kullanıcı oluştur
                    // ✅ FIX: Use DateTime.UtcNow for timezone safety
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

                // Email gönder
                var emailSent = await _emailService.SendVerificationCodeAsync(dto.Email, verificationCode);

                if (!emailSent)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Email gönderilemedi. Lütfen tekrar deneyin."
                    };
                }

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

                // Kod kontrolü
                if (user.EmailVerificationCode != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodu hatalı."
                    };
                }

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Süre kontrolü
                if (user.EmailVerificationCodeExpiry < DateTime.UtcNow)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodunun süresi dolmuş."
                    };
                }

                // Email'i doğrula
                user.IsEmailVerified = true;
                user.EmailVerificationCode = null;
                user.EmailVerificationCodeExpiry = null;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Token oluştur (öğrenciler için deviceHash olmadan - ilk login'de cihaz kaydedilecek)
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

                // Kullanıcı tipi kontrolü
                if (user.UserType != dto.UserType)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı tipi uyuşmuyor."
                    };
                }

                // Öğrenci numarası kontrolü (öğrenci ise)
                if (dto.UserType == UserRoles.Student)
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

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Sıfırlama kodu oluştur
                var resetCode = GenerateVerificationCode();
                var expiryTime = DateTime.UtcNow.AddMinutes(3);

                user.PasswordResetToken = resetCode;
                user.PasswordResetTokenExpiry = expiryTime;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Email gönder
                var emailSent = await _emailService.SendPasswordResetCodeAsync(dto.Email, resetCode);

                if (!emailSent)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Email gönderilemedi. Lütfen tekrar deneyin."
                    };
                }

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

                // Kod kontrolü
                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodu hatalı."
                    };
                }

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Süre kontrolü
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

                // Kod kontrolü
                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodu hatalı."
                    };
                }

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Süre kontrolü
                if (user.PasswordResetTokenExpiry < DateTime.UtcNow)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodunun süresi dolmuş."
                    };
                }

                // Yeni şifreyi kaydet
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
                user.PasswordResetToken = null;
                user.PasswordResetTokenExpiry = null;
                user.UpdatedDate = DateTime.UtcNow;

                // GÜVENLİK: Şifre değiştiğinde token versiyonunu artır (eski tokenları geçersiz kıl)
                await _deviceService.IncrementTokenVersionAsync(user.Id);

                await _context.SaveChangesAsync();

                // Yeni token oluştur (öğrenciler için deviceHash olmadan)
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

        #endregion

        #region Device Change (Unauthenticated 3-Step Flow)

        /// <summary>
        /// Step 1: Email ile öğrenciyi doğrula ve OTP kodu gönder
        /// </summary>
        public async Task<SendCodeResponseDto> SendDeviceChangeCodeAsync(DeviceChangeSendCodeDto dto, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                             u.IsActive && u.IsEmailVerified &&
                                             u.UserType == UserRoles.Student);

                if (user == null)
                {
                    // Güvenlik: Kullanıcı var mı yok mu belli etme
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresiyle kayıtlı aktif öğrenci bulunamadı."
                    };
                }

                // Aktif cihazı var mı kontrol et (yoksa ilk kayıt gerekli)
                var activeDevice = await _deviceService.GetActiveDeviceAsync(user.Id);
                if (activeDevice == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Kayıtlı bir cihazınız bulunmuyor. Lütfen önce sisteme giriş yaparak cihazınızı kaydedin."
                    };
                }

                // Rate limit kontrolü
                var canCreate = await _deviceService.CanCreateChangeRequestAsync(user.Id);
                if (!canCreate)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.DeviceChangeCodeSent,
                        user.Id,
                        "Rate limit aşıldı",
                        ipAddress, userAgent,
                        "/api/auth/device-change/send-code",
                        false,
                        "Aylık talep limiti aşıldı");

                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Aylık cihaz değişiklik talep limitinizi aştınız. Lütfen daha sonra tekrar deneyin."
                    };
                }

                // Bekleyen talep kontrolü
                var pendingRequest = await _deviceService.GetPendingChangeRequestAsync(user.Id);
                if (pendingRequest != null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Zaten bekleyen bir cihaz değişiklik talebiniz var. Lütfen mevcut talebin sonuçlanmasını bekleyin."
                    };
                }

                // 6 haneli OTP kodu oluştur
                var verificationCode = GenerateVerificationCode();
                var expiryTime = DateTime.UtcNow.AddMinutes(3);

                user.DeviceChangeVerificationCode = verificationCode;
                user.DeviceChangeVerificationCodeExpiry = expiryTime;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Email gönder
                var emailSent = await _emailService.SendDeviceChangeVerificationCodeAsync(dto.Email, verificationCode);

                if (!emailSent)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Email gönderilemedi. Lütfen tekrar deneyin."
                    };
                }

                await _deviceService.LogAuditAsync(
                    AuditActions.DeviceChangeCodeSent,
                    user.Id,
                    "Cihaz değişiklik doğrulama kodu gönderildi",
                    ipAddress, userAgent,
                    "/api/auth/device-change/send-code",
                    true);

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
                _logger.LogError(ex, "Error in SendDeviceChangeCodeAsync for {Email}", dto.Email);
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin."
                };
            }
        }

        /// <summary>
        /// Step 2: OTP kodunu doğrula ve verified token döndür
        /// </summary>
        public async Task<DeviceChangeVerifyResponseDto> VerifyDeviceChangeCodeAsync(DeviceChangeVerifyCodeDto dto, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                             u.IsActive && u.IsEmailVerified &&
                                             u.UserType == UserRoles.Student);

                if (user == null)
                {
                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                // Kod kontrolü
                if (string.IsNullOrEmpty(user.DeviceChangeVerificationCode) ||
                    user.DeviceChangeVerificationCode != dto.VerificationCode)
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.DeviceChangeCodeFailed,
                        user.Id,
                        "Hatalı doğrulama kodu girildi",
                        ipAddress, userAgent,
                        "/api/auth/device-change/verify-code",
                        false,
                        "Doğrulama kodu hatalı");

                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodu hatalı."
                    };
                }

                // Süre kontrolü
                if (user.DeviceChangeVerificationCodeExpiry < DateTime.UtcNow)
                {
                    // Süresi dolmuş kodu temizle
                    user.DeviceChangeVerificationCode = null;
                    user.DeviceChangeVerificationCodeExpiry = null;
                    user.UpdatedDate = DateTime.UtcNow;
                    await _context.SaveChangesAsync();

                    return new DeviceChangeVerifyResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodunun süresi dolmuş. Lütfen yeni kod talep edin."
                    };
                }

                // Verified token oluştur (64-byte, 10dk geçerli)
                var tokenBytes = new byte[64];
                using (var rng = System.Security.Cryptography.RandomNumberGenerator.Create())
                {
                    rng.GetBytes(tokenBytes);
                }
                var verifiedToken = Convert.ToBase64String(tokenBytes);

                // OTP alanlarını temizle, token'ı kaydet
                user.DeviceChangeVerificationCode = null;
                user.DeviceChangeVerificationCodeExpiry = null;
                user.DeviceChangeVerifiedToken = verifiedToken;
                user.DeviceChangeVerifiedTokenExpiry = DateTime.UtcNow.AddMinutes(10);
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                await _deviceService.LogAuditAsync(
                    AuditActions.DeviceChangeCodeVerified,
                    user.Id,
                    "Cihaz değişiklik doğrulama kodu onaylandı",
                    ipAddress, userAgent,
                    "/api/auth/device-change/verify-code",
                    true);

                return new DeviceChangeVerifyResponseDto
                {
                    Success = true,
                    Message = "Kod doğrulandı. Cihaz değişiklik talebinizi oluşturabilirsiniz.",
                    VerifiedToken = verifiedToken,
                    Email = dto.Email
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in VerifyDeviceChangeCodeAsync for {Email}", dto.Email);
                return new DeviceChangeVerifyResponseDto
                {
                    Success = false,
                    Message = "İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin."
                };
            }
        }

        /// <summary>
        /// Step 3: Verified token ile cihaz değişiklik talebi oluştur
        /// </summary>
        public async Task<DeviceChangeSubmitResponseDto> SubmitDeviceChangeRequestAsync(DeviceChangeSubmitDto dto, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                             u.IsActive && u.IsEmailVerified &&
                                             u.UserType == UserRoles.Student);

                if (user == null)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                // Verified token kontrolü (constant-time comparison)
                if (string.IsNullOrEmpty(user.DeviceChangeVerifiedToken) ||
                    string.IsNullOrEmpty(dto.VerifiedToken))
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Geçersiz veya süresi dolmuş doğrulama. Lütfen işlemi baştan başlatın."
                    };
                }

                var storedTokenBytes = Encoding.UTF8.GetBytes(user.DeviceChangeVerifiedToken);
                var providedTokenBytes = Encoding.UTF8.GetBytes(dto.VerifiedToken);

                if (storedTokenBytes.Length != providedTokenBytes.Length ||
                    !System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(storedTokenBytes, providedTokenBytes))
                {
                    await _deviceService.LogAuditAsync(
                        AuditActions.DeviceChangeSubmitted,
                        user.Id,
                        "Geçersiz verified token",
                        ipAddress, userAgent,
                        "/api/auth/device-change/submit",
                        false,
                        "Token doğrulama başarısız");

                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Geçersiz doğrulama. Lütfen işlemi baştan başlatın."
                    };
                }

                // Token süre kontrolü
                if (user.DeviceChangeVerifiedTokenExpiry < DateTime.UtcNow)
                {
                    user.DeviceChangeVerifiedToken = null;
                    user.DeviceChangeVerifiedTokenExpiry = null;
                    user.UpdatedDate = DateTime.UtcNow;
                    await _context.SaveChangesAsync();

                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama süreniz dolmuş. Lütfen işlemi baştan başlatın."
                    };
                }

                // Bekleyen talep kontrolü (race condition guard)
                var pendingRequest = await _deviceService.GetPendingChangeRequestAsync(user.Id);
                if (pendingRequest != null)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Zaten bekleyen bir cihaz değişiklik talebiniz var."
                    };
                }

                // Rate limit kontrolü
                var canCreate = await _deviceService.CanCreateChangeRequestAsync(user.Id);
                if (!canCreate)
                {
                    return new DeviceChangeSubmitResponseDto
                    {
                        Success = false,
                        Message = "Aylık cihaz değişiklik talep limitinizi aştınız."
                    };
                }

                // Cihaz değişiklik talebi oluştur (mevcut DeviceService altyapısı)
                var request = await _deviceService.CreateChangeRequestAsync(
                    user.Id,
                    dto.NewDeviceFingerprint,
                    dto.NewDeviceName,
                    dto.Reason,
                    ipAddress,
                    userAgent);

                // Token alanlarını temizle
                user.DeviceChangeVerifiedToken = null;
                user.DeviceChangeVerifiedTokenExpiry = null;
                user.UpdatedDate = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                await _deviceService.LogAuditAsync(
                    AuditActions.DeviceChangeSubmitted,
                    user.Id,
                    $"Cihaz değişiklik talebi oluşturuldu (login sayfasından). Request ID: {request.Id}",
                    ipAddress, userAgent,
                    "/api/auth/device-change/submit",
                    true);

                return new DeviceChangeSubmitResponseDto
                {
                    Success = true,
                    Message = "Cihaz değişiklik talebiniz başarıyla oluşturuldu. Talebiniz yönetici onayına gönderildi. Sonuç email adresinize bildirilecektir.",
                    RequestId = request.Id
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SubmitDeviceChangeRequestAsync for {Email}", dto.Email);
                return new DeviceChangeSubmitResponseDto
                {
                    Success = false,
                    Message = "İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin."
                };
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

        #region Helper Methods

        private string GenerateVerificationCode()
        {
            // ✅ SECURITY FIX: Use cryptographically secure random number generator
            using var rng = System.Security.Cryptography.RandomNumberGenerator.Create();
            var bytes = new byte[4];
            rng.GetBytes(bytes);
            var randomNumber = BitConverter.ToUInt32(bytes, 0);
            var code = (randomNumber % 900000) + 100000; // 100000-999999 range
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
                DepartmentName = user.Department?.Name
            };
        }

        #endregion
    }
}