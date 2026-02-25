using AspNetCoreRateLimit;
using BCrypt.Net; // SeedData iÃ§in eklendi
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Logging;
using UniversiteYoklamaAPI.Middleware;
using UniversiteYoklamaAPI.Models; // SeedData iÃ§in eklendi
using UniversiteYoklamaAPI.Services;
using OfficeOpenXml;
using Fido2NetLib;

ExcelPackage.License.SetNonCommercialOrganization("Malatya Turgut Ozal Universitesi");

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();

// Database
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// âœ… SECURITY FIX #7: Rate limiting configuration
builder.Services.AddMemoryCache();
builder.Services.Configure<IpRateLimitOptions>(options =>
{
    options.EnableEndpointRateLimiting = true;
    options.StackBlockedRequests = false;
    options.RealIpHeader = "X-Real-IP";
    options.ClientIdHeader = "X-ClientId";
    options.HttpStatusCode = 429;
    options.QuotaExceededResponse = new QuotaExceededResponse
    {
        Content = "{{ \"message\": \"Rate limit exceeded. Please try again later.\" }}",
        ContentType = "application/json",
        StatusCode = 429
    };

    // Global rate limit: 100 requests per minute per IP
    options.GeneralRules = new List<RateLimitRule>
    {
        new RateLimitRule
        {
            Endpoint = "*",
            Period = "1m",
            Limit = 100
        },
        // Strict rate limits for authentication endpoints
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/login",
            Period = "1m",
            Limit = 5
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/register",
            Period = "1h",
            Limit = 3
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/forgot-password",
            Period = "1h",
            Limit = 3
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/reset-password",
            Period = "1h",
            Limit = 5
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/verify-email",
            Period = "1h",
            Limit = 10
        },
        // Device change endpoints
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/device-change/send-code",
            Period = "1h",
            Limit = 3
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/device-change/verify-code",
            Period = "1h",
            Limit = 10
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/device-change/submit",
            Period = "1h",
            Limit = 5
        },
        // WebAuthn endpoints
        new RateLimitRule
        {
            Endpoint = "POST:/api/webauthn/register/options",
            Period = "1h",
            Limit = 10
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/webauthn/register/complete",
            Period = "1h",
            Limit = 10
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/webauthn/login/options",
            Period = "1h",
            Limit = 20
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/webauthn/login/complete",
            Period = "1h",
            Limit = 20
        }
    };
});

builder.Services.AddSingleton<IIpPolicyStore, MemoryCacheIpPolicyStore>();
builder.Services.AddSingleton<IRateLimitCounterStore, MemoryCacheRateLimitCounterStore>();
builder.Services.AddSingleton<IRateLimitConfiguration, RateLimitConfiguration>();
builder.Services.AddSingleton<IProcessingStrategy, AsyncKeyLockProcessingStrategy>();
builder.Services.AddInMemoryRateLimiting();

// JWT Authentication
// âœ… SECURITY FIX #3: Read JWT secret from environment variable
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secret = Environment.GetEnvironmentVariable("JWT_SECRET");

// Fallback to config only in development
if (string.IsNullOrEmpty(secret))
{
    if (builder.Environment.IsDevelopment())
    {
        secret = jwtSettings["Secret"];
        if (!string.IsNullOrEmpty(secret))
        {
            Console.WriteLine("âš ï¸  WARNING: Using JWT secret from appsettings.json (Development only)");
        }
    }
}

if (string.IsNullOrEmpty(secret))
{
    throw new InvalidOperationException(
        "JWT Secret not configured. Set JWT_SECRET environment variable or configure in appsettings.json (development only)");
}

var key = Encoding.ASCII.GetBytes(secret);

// âœ… SECURITY FIX #5: Validate email settings in production
if (builder.Environment.IsProduction())
{
    var emailSettings = builder.Configuration.GetSection("EmailSettings");
    var smtpUser = emailSettings["SmtpUser"];
    var smtpPassword = emailSettings["SmtpPassword"];

    // Check for placeholder values
    if (string.IsNullOrEmpty(smtpUser) ||
        smtpUser.Contains("YOUR_") ||
        smtpUser.Contains("GMAIL_ADDRESS") ||
        string.IsNullOrEmpty(smtpPassword) ||
        smtpPassword.Contains("YOUR_") ||
        smtpPassword.Contains("APP_PASSWORD"))
    {
        throw new InvalidOperationException(
            "Email settings contain placeholder values. Configure proper SMTP credentials before deploying to production.");
    }
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = builder.Environment.IsProduction();
    // âœ… SECURITY FIX #4: Disable token storage in authentication properties
    options.SaveToken = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };

    // DPoP desteği: "Authorization: DPoP <token>" scheme'ini parse et
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var auth = context.Request.Headers.Authorization.ToString();
            if (auth.StartsWith("DPoP ", StringComparison.OrdinalIgnoreCase))
            {
                context.Token = auth["DPoP ".Length..].Trim();
            }
            return Task.CompletedTask;
        }
    };
});

// Gï¿½NCELLENDï¿½ (ï¿½kinci versiyondan Yetkilendirme Politikalarï¿½ eklendi)
builder.Services.AddAuthorization(options =>
{
    // Yeni rol hiyerarÅŸisi politikalarÄ±
    options.AddPolicy("AlfaAdminOnly", policy =>
        policy.RequireRole("AlfaAdmin"));

    options.AddPolicy("SuperAdminOnly", policy =>
        policy.RequireRole("SuperAdmin"));

    options.AddPolicy("SuperAdminOrAbove", policy =>
        policy.RequireRole("AlfaAdmin", "SuperAdmin"));

    options.AddPolicy("AdminOrAbove", policy =>
        policy.RequireRole("AlfaAdmin", "SuperAdmin", "Admin"));

    options.AddPolicy("TeacherOrAbove", policy =>
        policy.RequireRole("AlfaAdmin", "SuperAdmin", "Admin", "Teacher"));

    // Mevcut politikalar (geriye uyumluluk iÃ§in korundu)
    options.AddPolicy("AdminOnly", policy =>
        policy.RequireRole("Admin"));

    options.AddPolicy("TeacherOnly", policy =>
        policy.RequireRole("Teacher"));

    options.AddPolicy("StudentOnly", policy =>
        policy.RequireRole("Student"));

    options.AddPolicy("AdminOrTeacher", policy =>
        policy.RequireRole("AlfaAdmin", "SuperAdmin", "Admin", "Teacher"));

    options.AddPolicy("TeacherOrStudent", policy =>
        policy.RequireRole("Teacher", "Student"));

    options.AddPolicy("AllRoles", policy =>
        policy.RequireRole("AlfaAdmin", "SuperAdmin", "Admin", "Teacher", "Student"));
});


// âœ… SECURITY FIX #9: CORS configuration with HTTP restriction in production
var corsSettings = builder.Configuration.GetSection("CorsSettings");
var configuredOrigins = corsSettings.GetSection("AllowedOrigins").Get<string[]>() ??
    new[] {
        "http://localhost:3000",
        "https://localhost:3000",
        "https://yoklama.ozal.edu.tr",
        "https://www.yoklama.ozal.edu.tr"
    };

// Filter out HTTP origins in production
string[] allowedOrigins;
if (builder.Environment.IsProduction())
{
    allowedOrigins = configuredOrigins
        .Where(origin => origin.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        .ToArray();

    if (allowedOrigins.Length == 0)
    {
        throw new InvalidOperationException(
            "No HTTPS origins configured for production. Production requires HTTPS origins only.");
    }

    Console.WriteLine($"âœ… Production CORS: {allowedOrigins.Length} HTTPS origins allowed");
}
else
{
    allowedOrigins = configuredOrigins;
    Console.WriteLine($"âš ï¸  Development CORS: {allowedOrigins.Length} origins allowed (including HTTP)");
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("DefaultPolicy", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });

    // AllowAll policy for development only
    if (builder.Environment.IsDevelopment())
    {
        options.AddPolicy("AllowAll", policyBuilder =>
        {
            policyBuilder.AllowAnyOrigin()
                        .AllowAnyMethod()
                        .AllowAnyHeader();
        });
    }
});

// System Time Service (Singleton - DB'den timezone okur)
builder.Services.AddSingleton<ISystemTimeService, SystemTimeService>();

// Services (ï¿½lk versiyondaki arayï¿½z (interface) tabanlï¿½ kayï¿½tlar korundu)
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IAttendanceService, AttendanceService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IScheduleService, ScheduleService>();
builder.Services.AddScoped<IScheduleConflictService, ScheduleConflictService>();
builder.Services.AddScoped<ILocationService, LocationService>();
builder.Services.AddScoped<ReportService>(); // Concrete ReportService (ilk versiyonda vardï¿½)
builder.Services.AddHostedService<SessionFinalizationService>(); // Hosted service (ilk versiyonda vardï¿½)
builder.Services.AddHostedService<WebAuthnCleanupService>(); // Cleanup expired challenges & device requests
builder.Services.AddScoped<IRoleManagementService, RoleManagementService>();
builder.Services.AddScoped<ISuperAdminService, SuperAdminService>();
builder.Services.AddScoped<IAlfaAdminService, AlfaAdminService>();
builder.Services.AddScoped<IDeviceService, DeviceService>();
builder.Services.AddScoped<IAbsenceLimitService, AbsenceLimitService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<ISchedulePlannerService, SchedulePlannerService>();

// WebAuthn/FIDO2 Configuration
builder.Services.AddFido2(options =>
{
    var fido2Config = builder.Configuration.GetSection("Fido2");
    options.ServerDomain = fido2Config["ServerDomain"] ?? "localhost";
    options.ServerName = fido2Config["ServerName"] ?? "MTÜ Yoklama Sistemi";
    options.Origins = fido2Config.GetSection("Origins").Get<HashSet<string>>()
        ?? new HashSet<string> { "https://localhost:5173", "http://localhost:5173" };
});
builder.Services.AddScoped<IWebAuthnService, WebAuthnService>();

// DPoP (Demonstration of Proof-of-Possession) services
builder.Services.AddSingleton<IDPoPReplayStore, MemoryDPoPReplayStore>();


// Swagger/OpenAPI (ï¿½lk versiyondaki geliï¿½miï¿½ yapï¿½ korundu)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Ãœniversite Yoklama API",
        Version = "v1",
        Description = "Malatya Turgut Ã–zal Ãœniversitesi Yoklama Otomasyonu API"
    });

    var securityScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "JWT Bearer token",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    };

    options.AddSecurityDefinition("Bearer", securityScheme);

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { securityScheme, new[] { "Bearer" } }
    });
});

// Logging (ï¿½lk versiyondaki dosya loglama yapï¿½sï¿½ korundu)
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();
// Add simple file logger (writes appended entries to Logs/backend.log)
var logFilePath = Path.Combine(builder.Environment.ContentRootPath, "Logs", "backend.log");
builder.Logging.AddProvider(new FileLoggerProvider(logFilePath, Microsoft.Extensions.Logging.LogLevel.Debug));

// SPA (React) dosyalarï¿½ iï¿½in (ï¿½lk versiyondan)
builder.Services.AddSpaStaticFiles(configuration =>
{
    configuration.RootPath = "ClientApp/build"; // React build klasï¿½rï¿½
});

var app = builder.Build();

// Semester modeline dinamik zaman sağlayıcı ata
var timeService = app.Services.GetRequiredService<ISystemTimeService>();
Semester.CurrentTimeProvider = () => timeService.GetNow();
SingleSessionDto.LocalNow = () => timeService.GetNow();
ExpandedSessionDto.LocalNow = () => timeService.GetNow();

// Configure the HTTP request pipeline.

// âœ… SECURITY FIX #8: Add security headers (should be early in pipeline)
app.UseMiddleware<SecurityHeadersMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "ï¿½niversite Yoklama API V1");
        c.RoutePrefix = string.Empty; // Swagger UI'yi root'ta gï¿½ster
    });

    // Development'ta AllowAll CORS politikasï¿½nï¿½ kullan
    app.UseCors("AllowAll");
}
else
{
    // Production'da DefaultPolicy kullan (ï¿½lk versiyondan)
    app.UseCors("DefaultPolicy");
}

app.UseHttpsRedirection();

// âœ… SECURITY FIX #7: Enable rate limiting middleware
app.UseIpRateLimiting();

// Statik dosya servisi iï¿½in yapï¿½landï¿½rma (ï¿½lk versiyondan)
var provider = new FileExtensionContentTypeProvider();
provider.Mappings[".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
provider.Mappings[".doc"] = "application/msword";

// Uploads klasï¿½rï¿½nï¿½ kontrol et ve yoksa oluï¿½tur (ï¿½lk versiyondan)
var uploadsPath = Path.Combine(builder.Environment.ContentRootPath, "Uploads");
if (!Directory.Exists(uploadsPath))
{
    Directory.CreateDirectory(uploadsPath);
}

app.UseDefaultFiles();

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(uploadsPath),
    RequestPath = "/Uploads",
    ContentTypeProvider = provider
});

app.UseStaticFiles();
app.UseSpaStaticFiles(); // SPA iï¿½in eklendi (ï¿½lk versiyondan)

// Authentication & Authorization
app.UseAuthentication();

// DPoP validation: Authorization: DPoP scheme doğrulaması (Bearer geriye uyumlu)
app.UseMiddleware<DPoPValidationMiddleware>();

// Token version validation middleware
// This must be placed AFTER UseAuthentication() and BEFORE UseAuthorization()
app.UseMiddleware<TokenVersionValidationMiddleware>();

app.UseAuthorization();

// Controllers
app.MapControllers();

// Gï¿½NCELLENDï¿½ (ï¿½kinci versiyondan SeedData mantï¿½ï¿½ï¿½ eklendi)
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider; // ServiceProvider'ï¿½ al
    var context = services.GetRequiredService<ApplicationDbContext>();
    try
    {
        context.Database.Migrate();

        // SeedData metodunu ï¿½aï¿½ï¿½r (ï¿½kinci versiyondan)
        SeedData(context);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Veritabanï¿½ migration VEYA seeding uygulanï¿½rken hata oluï¿½tu.");
    }
}

app.MapFallbackToFile("index.html"); // SPA Fallback (ï¿½lk versiyondan)

app.Run();

// EKLENDï¿½ (ï¿½kinci versiyondan SeedData metodu)
void SeedData(ApplicationDbContext context)
{
    // Ensure a default Admin user exists
    if (!context.Users.Any(u => u.UserType == "Admin"))
    {
        // Create default admin user (UserType set to Admin)
        var admin = new User
        {
            Email = "admin@ozal.edu.tr",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123"),
            FirstName = "Admin",
            LastName = "Danisman",
            UserType = "Admin",
            FacultyId = 1, // MÃ¼hendislik FakÃ¼ltesi
            DepartmentId = 1, // Bilgisayar MÃ¼hendisliÄŸi
            IsActive = true,
            IsEmailVerified = true,
            CreatedDate = DateTime.UtcNow,
            UpdatedDate = DateTime.UtcNow
        };

        context.Users.Add(admin);
        context.SaveChanges();
    }

    // Ensure a default AlfaAdmin user exists
    if (!context.Users.Any(u => u.UserType == "AlfaAdmin"))
    {
        var alfaAdmin = new User
        {
            Email = "rektor@ozal.edu.tr",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Rektor123"),
            FirstName = "Sistem",
            LastName = "RektÃ¶r",
            UserType = "AlfaAdmin",
            FacultyId = null, // AlfaAdmin tÃ¼m fakÃ¼ltelere eriÅŸir
            DepartmentId = null, // AlfaAdmin bÃ¶lÃ¼mlerle sÄ±nÄ±rlÄ± deÄŸil
            IsActive = true,
            IsEmailVerified = true,
            CreatedDate = DateTime.UtcNow,
            UpdatedDate = DateTime.UtcNow
        };

        context.Users.Add(alfaAdmin);
        context.SaveChanges();
    }

    // Migrate existing Advisor users to Admin role
    var advisorUsers = context.Users.Where(u => u.UserType == "Advisor").ToList();
    foreach (var user in advisorUsers)
    {
        user.UserType = "Admin";
        // Assign default department if not set
        if (!user.DepartmentId.HasValue)
        {
            user.DepartmentId = 1; // Default to Bilgisayar MÃ¼hendisliÄŸi
            user.FacultyId = 1; // Default to MÃ¼hendislik FakÃ¼ltesi
        }
    }

    if (advisorUsers.Count > 0)
    {
        context.SaveChanges();
    }

    // Ensure default system settings exist (timezone)
    if (!context.SystemSettings.Any(s => s.SettingKey == "timezone"))
    {
        context.SystemSettings.Add(new SystemSetting
        {
            SettingKey = "timezone",
            SettingValue = "Turkey Standard Time",
            Description = "Sistem zaman dilimi"
        });
        context.SaveChanges();
    }
}