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
        private readonly ILogger<AuthService> _logger;

        public AuthService(
            ApplicationDbContext context,
            IConfiguration configuration,
            IEmailService emailService,
            IDeviceService deviceService,
            IWebAuthnService webAuthnService,
            ILogger<AuthService> logger)
        {
            _context = context;
            _configuration = configuration;
            _emailService = emailService;
            _deviceService = deviceService;
            _webAuthnService = webAuthnService;
            _logger = logger;
        }

        #region WebAuthn-Zorunlu Login

        /// <summary>
        /// Zero Trust Login:
        /// Öğrenciler → E-posta+şifre doğru ise WebAuthn assertion/registration options döner
        /// Öğretmen/Admin → E-posta+şifre doğru ise doğrudan JWT döner
        /// </summary>
        public async Task<AuthResponseWithDeviceDto> LoginAsync(LoginDto loginDto, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null)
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

                // ÖĞRENCİ İÇİN WEBAUTHN ZORUNLU
                if (user.UserType == UserRoles.Student)
                {
                    return await HandleStudentLoginAsync(user, ipAddress, userAgent, dpopKeyThumbprint);
                }

                // DİĞER ROLLER İÇİN NORMAL LOGIN (WebAuthn yok)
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

        /// <summary>
        /// Zero Trust öğrenci login akışı:
        /// - Aktif WebAuthn credential VAR → assertion options döndür (doğrulama gerekli)
        /// - Aktif WebAuthn credential YOK → registration options döndür (cihaz kaydı gerekli)
        /// FingerprintJS YOK — sadece WebAuthn/FIDO2
        /// </summary>
        private async Task<AuthResponseWithDeviceDto> HandleStudentLoginAsync(
            User user,
            string? ipAddress,
            string? userAgent,
            string? dpopKeyThumbprint = null)
        {
            // Aktif WebAuthn credential var mı?
            var hasCredential = await _context.WebAuthnCredentials
                .AnyAsync(c => c.UserId == user.Id && c.IsActive);

            if (hasCredential)
            {
                // SENARYO 1: Credential var → assertion options döndür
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
                    "WebAuthn assertion gerekli — credential mevcut",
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
                    // Token YOK — WebAuthn assertion tamamlandıktan sonra verilecek
                };
            }
            else
            {
                // SENARYO 2: Credential yok → registration options döndür
                var options = await _webAuthnService.GetRegistrationOptionsForLoginAsync(
                    user.Id, user.Email, ipAddress, userAgent);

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
                    // Token YOK — WebAuthn registration tamamlandıktan sonra verilecek
                };
            }
        }

        #endregion

        #region JWT Token Generation

        /// <summary>
        /// JWT token oluşturur
        /// webAuthnCredentialId: Öğrenciler için WebAuthn credential DB ID'si (diğer roller için null)
        /// dpopKeyThumbprint: DPoP public key thumbprint (sender-constrained token için)
        /// </summary>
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

            // Öğrenciler için WebAuthn credential ID claim'i
            if (webAuthnCredentialId.HasValue)
            {
                claims.Add(new Claim("webAuthnCredentialId", webAuthnCredentialId.Value.ToString()));
                claims.Add(new Claim("authMethod", "webauthn"));
            }

            // DPoP sender-constrained token: cnf.jkt claim'i ile key binding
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
                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified && u.IsActive))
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
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified && u.IsActive))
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
                    unverifiedUser.UpdatedDate = DateTime.UtcNow;
                }
                else
                {
                    // Yeni kullanıcı oluştur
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

                // Öğrenciler için token oluşturma — ilk login'de WebAuthn kaydedilecek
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

                // Kullanıcı tipi kontrolü (opsiyonel — geriye uyumluluk)
                if (!string.IsNullOrEmpty(dto.UserType) && user.UserType != dto.UserType)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı tipi uyuşmuyor."
                    };
                }

                // Öğrenci numarası kontrolü (opsiyonel — geriye uyumluluk)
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

                // Yeni token oluştur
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

        /// <summary>
        /// Oturum açık kullanıcı için şifre değiştirme.
        /// Mevcut şifreyi doğrular, yeni şifreyi kaydeder, ForcePasswordChange = false yapar.
        /// </summary>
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

                // Eski tokenları geçersiz kıl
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

        /// <summary>
        /// Step 1: Öğrenci email'ine 6 haneli OTP kodu gönderir
        /// </summary>
        public async Task<SendCodeResponseDto> SendDeviceChangeCodeAsync(DeviceChangeSendCodeDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());

                if (user == null || !user.IsActive)
                {
                    // Güvenlik: Kullanıcı bulunamasa bile başarılı gibi davran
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

                // Rate limit: Son 3 dakikada zaten kod gönderilmiş mi?
                if (user.DeviceChangeVerificationCodeExpiry.HasValue &&
                    user.DeviceChangeVerificationCodeExpiry.Value > DateTime.UtcNow)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Zaten bir doğrulama kodu gönderildi. Lütfen süresinin dolmasını bekleyin."
                    };
                }

                // 6 haneli OTP üret
                var code = GenerateVerificationCode();
                user.DeviceChangeVerificationCode = code;
                user.DeviceChangeVerificationCodeExpiry = DateTime.UtcNow.AddMinutes(3);
                // Önceki verified token'ı temizle
                user.DeviceChangeVerifiedToken = null;
                user.DeviceChangeVerifiedTokenExpiry = null;

                await _context.SaveChangesAsync();

                // Email gönder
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

        /// <summary>
        /// Step 2: OTP kodunu doğrular ve tek kullanımlık verified token döner
        /// </summary>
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

                // OTP kontrolü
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

                // OTP doğrulandı — verified token üret (64 byte, Base64)
                using var rng = System.Security.Cryptography.RandomNumberGenerator.Create();
                var tokenBytes = new byte[64];
                rng.GetBytes(tokenBytes);
                var verifiedToken = Convert.ToBase64String(tokenBytes);

                user.DeviceChangeVerifiedToken = verifiedToken;
                user.DeviceChangeVerifiedTokenExpiry = DateTime.UtcNow.AddMinutes(10);
                // OTP kodunu temizle (tek kullanım)
                user.DeviceChangeVerificationCode = null;
                user.DeviceChangeVerificationCodeExpiry = null;

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Device change code verified for {Email}. Verified token issued (10 min expiry).",
                    user.Email);

                return new DeviceChangeVerifyResponseDto
                {
                    Success = true,
                    Message = "Doğrulama başarılı.",
                    VerifiedToken = verifiedToken,
                    Email = user.Email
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

        /// <summary>
        /// Step 3: Verified token ile cihaz değişiklik talebi oluşturur
        /// </summary>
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

                // Verified token kontrolü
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

                // Mevcut bekleyen talep var mı?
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

                // Talep oluştur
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

                // Token'ı temizle (tek kullanım)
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
