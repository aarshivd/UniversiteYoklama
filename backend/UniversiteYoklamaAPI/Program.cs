using AspNetCoreRateLimit;
using BCrypt.Net; // SeedData iÃ§in eklendi
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;
using System.Text;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Filters;
using UniversiteYoklamaAPI.Hubs;
using UniversiteYoklamaAPI.Jobs;
using UniversiteYoklamaAPI.Logging;
using UniversiteYoklamaAPI.Middleware;
using UniversiteYoklamaAPI.Models; // SeedData iÃ§in eklendi
using UniversiteYoklamaAPI.Services;
using OfficeOpenXml;
using Fido2NetLib;
using Quartz;

ExcelPackage.License.SetNonCommercialOrganization("Malatya Turgut Ozal Universitesi");

// ─── Serilog: configure before WebApplication.CreateBuilder so startup errors are also logged ───
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft", Serilog.Events.LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.EntityFrameworkCore", Serilog.Events.LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .WriteTo.Console(
        outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}")
    .WriteTo.File(
        path: "Logs/backend-.log",
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: 30,
        outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Message:lj}{NewLine}{Exception}")
    .CreateLogger();

var builder = WebApplication.CreateBuilder(args);

// Replace default logging with Serilog
builder.Host.UseSerilog();

// Add services to the container.
builder.Services.AddControllers(options =>
{
    options.Filters.Add<ValidateModelStateFilter>();
})
.AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(
        new System.Text.Json.Serialization.JsonStringEnumConverter());
});

// Use our ValidateModelStateFilter instead of default 400 auto-response
builder.Services.Configure<Microsoft.AspNetCore.Mvc.ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});

// Database
var dbConnectionString = Environment.GetEnvironmentVariable("DB_CONNECTION_STRING")
    ?? builder.Configuration.GetConnectionString("DefaultConnection")!;

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    options.UseSqlServer(dbConnectionString, sqlOptions =>
    {
        sqlOptions.CommandTimeout(60);
        sqlOptions.EnableRetryOnFailure(
            maxRetryCount: 3,
            maxRetryDelay: TimeSpan.FromSeconds(5),
            errorNumbersToAdd: null);
    });
    if (!builder.Environment.IsProduction())
        options.EnableSensitiveDataLogging();
});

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
            Log.Warning("JWT secret appsettings.json{0}dan okunuyor (yalnizca gelistirme ortami).", String.Empty);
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
        "http://localhost:5173",
        "https://localhost:5173",
        "http://localhost:5174",
        "https://localhost:5174",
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

    Log.Information("Production CORS: {Count} HTTPS origin izin veriliyor", allowedOrigins.Length);
}
else
{
    allowedOrigins = configuredOrigins;
    Log.Warning("Development CORS: {Count} origin izin veriliyor (HTTP dahil)", allowedOrigins.Length);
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
            policyBuilder.SetIsOriginAllowed(_ => true)
                        .AllowAnyMethod()
                        .AllowAnyHeader()
                        .AllowCredentials();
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
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IExamSessionService, ExamSessionService>();
builder.Services.AddScoped<DataAnonymizationService>();

// API Versioning — Header tabanlı okuma (X-API-Version), URL segment eklenmez
// Ilk asama icin v1.0 varsayilan; breaking change oldugunda v2.0 eklenir
builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new Asp.Versioning.ApiVersion(1, 0);
    options.AssumeDefaultVersionWhenUnspecified = true;
    options.ReportApiVersions = true;
    options.ApiVersionReader = new Asp.Versioning.HeaderApiVersionReader("X-API-Version");
});

// Quartz — Scheduled Jobs
builder.Services.AddQuartz(q =>
{
    q.UseMicrosoftDependencyInjectionJobFactory();

    var jobKey = new JobKey("AuditLogArchiveJob");
    q.AddJob<AuditLogArchiveJob>(opts => opts.WithIdentity(jobKey));

    q.AddTrigger(opts => opts
        .ForJob(jobKey)
        .WithIdentity("AuditLogArchiveJob-Trigger")
        // Her gece saat 02:00 (UTC) — Türkiye UTC+3 için 23:00 TR saati
        .WithCronSchedule("0 0 23 * * ?", x => x.InTimeZone(TimeZoneInfo.Utc)));

    // AutoCloseSessionsJob — her 5 dakikada bir calisir
    var autoCloseKey = new JobKey("AutoCloseSessionsJob");
    q.AddJob<AutoCloseSessionsJob>(opts => opts.WithIdentity(autoCloseKey));
    q.AddTrigger(opts => opts
        .ForJob(autoCloseKey)
        .WithIdentity("AutoCloseSessionsJob-Trigger")
        .WithCronSchedule("0 0/5 * * * ?"));

    // DataRetentionJob — her ayin 1'inde 03:00 UTC
    var retentionKey = new JobKey("DataRetentionJob");
    q.AddJob<DataRetentionJob>(opts => opts.WithIdentity(retentionKey));
    q.AddTrigger(opts => opts
        .ForJob(retentionKey)
        .WithIdentity("DataRetentionJob-Trigger")
        .WithCronSchedule("0 0 3 1 * ?", x => x.InTimeZone(TimeZoneInfo.Utc)));
});
builder.Services.AddQuartzHostedService(q => q.WaitForJobsToComplete = true);

// SignalR — real-time attendance updates for teacher's active session page
builder.Services.AddSignalR(options =>
{
    options.MaximumReceiveMessageSize = 32 * 1024; // 32 KB
    options.EnableDetailedErrors = builder.Environment.IsDevelopment();
});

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
        Title = "Üniversite Yoklama API",
        Version = "v1",
        Description = "Malatya Turgut Özal Üniversitesi Yoklama Otomasyonu API"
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


// Configure the HTTP request pipeline.

// CORS Preflight: Tüm OPTIONS isteklerini pipeline'ın en başında handle et
// Bu handler diğer tüm middleware'lerden ÖNCE çalışır — rate limiter, security headers vb. bypass edilir
var originsSet = new HashSet<string>(allowedOrigins, StringComparer.OrdinalIgnoreCase);
app.Use(async (context, next) =>
{
    if (context.Request.Method == "OPTIONS")
    {
        var origin = context.Request.Headers.Origin.ToString();
        var isAllowed = app.Environment.IsDevelopment() || originsSet.Contains(origin);

        if (!string.IsNullOrEmpty(origin) && isAllowed)
        {
            context.Response.StatusCode = 204;
            context.Response.Headers.Append("Access-Control-Allow-Origin", origin);
            context.Response.Headers.Append("Access-Control-Allow-Methods",
                "GET, POST, PUT, DELETE, PATCH, OPTIONS");
            context.Response.Headers.Append("Access-Control-Allow-Headers",
                "Content-Type, Authorization, DPoP, X-Correlation-Id, X-API-Version");
            context.Response.Headers.Append("Access-Control-Allow-Credentials", "true");
            context.Response.Headers.Append("Access-Control-Max-Age", "86400");
            return;
        }
    }
    await next();
});

// Global exception handler — catches unhandled exceptions and returns a consistent JSON error response
app.UseExceptionHandler(appBuilder =>
{
    appBuilder.Run(async context =>
    {
        context.Response.StatusCode = 500;
        context.Response.ContentType = "application/json";

        var exceptionFeature = context.Features.Get<IExceptionHandlerFeature>();
        if (exceptionFeature?.Error is not null)
        {
            Log.Error(exceptionFeature.Error, "Unhandled exception at {Path}", context.Request.Path);
        }

        var isDev = app.Environment.IsDevelopment();
        var message = isDev
            ? (exceptionFeature?.Error?.Message ?? "Sunucu hatası oluştu.")
            : "Sunucu hatası oluştu.";

        await context.Response.WriteAsJsonAsync(
            ApiResponseDto<object>.ErrorResult(message));
    });
});

// Correlation ID — pipeline'in en basina eklenir (her log satirina CorrelationId scope'u ekler)
app.UseMiddleware<CorrelationIdMiddleware>();

// Routing (EXPLICIT — CORS'tan önce olmalı, Microsoft önerisi)
app.UseRouting();

// CORS — UseRouting'den sonra, UseAuthentication'dan önce (Microsoft önerisi)
if (app.Environment.IsDevelopment())
{
    app.UseCors("AllowAll");
}
else
{
    app.UseCors("DefaultPolicy");
}

// SECURITY FIX #8: Add security headers (should be after CORS, so CORS headers can be set on OPTIONS)
app.UseMiddleware<SecurityHeadersMiddleware>();

// HTTPS redirect — sadece production'da (development'ta HTTP kullanılır)
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

// SECURITY FIX #7: Enable rate limiting middleware
app.UseIpRateLimiting();

// Statik dosya servisi
var provider = new FileExtensionContentTypeProvider();
provider.Mappings[".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
provider.Mappings[".doc"] = "application/msword";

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
app.UseSpaStaticFiles();

// Swagger — sadece development
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Universite Yoklama API V1");
        c.RoutePrefix = string.Empty;
    });
}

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

// SignalR Hub endpoint
app.MapHub<AttendanceHub>("/hubs/attendance");

using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var context = services.GetRequiredService<ApplicationDbContext>();
    var startupLogger = services.GetRequiredService<ILogger<Program>>();
    try
    {
        // Existing DB adoption: if __EFMigrationsHistory doesn't exist yet but tables do,
        // stamp InitialCreate as applied so Migrate() doesn't try to re-create tables.
        try
        {
            context.Database.ExecuteSqlRaw(@"
                IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = '__EFMigrationsHistory')
                BEGIN
                    CREATE TABLE [__EFMigrationsHistory](
                        [MigrationId] nvarchar(150) NOT NULL,
                        [ProductVersion] nvarchar(32) NOT NULL,
                        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY CLUSTERED ([MigrationId] ASC)
                    );
                    IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Users')
                    BEGIN
                        INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
                        VALUES ('20260304085714_InitialCreate', '10.0.1');
                    END
                END");
        }
        catch (Exception stampEx)
        {
            startupLogger.LogWarning(stampEx, "Migration history stamp step failed (non-critical).");
        }

        context.Database.Migrate();
        SeedData(context);
    }
    catch (Exception ex)
    {
        startupLogger.LogError(ex, "Veritabanı migration veya seeding sırasında hata oluştu.");
    }
}

app.MapFallbackToFile("index.html"); // SPA Fallback (ï¿½lk versiyondan)

app.Run();

// SeedData metodu
void SeedData(ApplicationDbContext context)
{
    // Seed şifreleri environment variable'dan oku; production'da varsayılan kullanılırsa uyar
    var adminSeedPassword = Environment.GetEnvironmentVariable("ADMIN_SEED_PASSWORD") ?? "Admin123";
    var alfaAdminSeedPassword = Environment.GetEnvironmentVariable("ALFAADMIN_SEED_PASSWORD") ?? "Rektor123";

    var isProduction = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Production";
    if (isProduction)
    {
        if (Environment.GetEnvironmentVariable("ADMIN_SEED_PASSWORD") == null)
            Log.Warning("GUVENLIK: ADMIN_SEED_PASSWORD env var ayarlanmamis. Varsayilan sifre kullaniliyor!");
        if (Environment.GetEnvironmentVariable("ALFAADMIN_SEED_PASSWORD") == null)
            Log.Warning("GUVENLIK: ALFAADMIN_SEED_PASSWORD env var ayarlanmamis. Varsayilan sifre kullaniliyor!");
    }

    // Ensure a default Admin user exists
    if (!context.Users.Any(u => u.UserType == "Admin"))
    {
        // Create default admin user (UserType set to Admin)
        var admin = new User
        {
            Email = "admin@ozal.edu.tr",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminSeedPassword),
            FirstName = "Admin",
            LastName = "Danisman",
            UserType = "Admin",
            FacultyId = 1,
            DepartmentId = 1,
            IsActive = true,
            IsEmailVerified = true,
            ForcePasswordChange = true, // İlk girişte şifre değişimi zorunlu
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
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(alfaAdminSeedPassword),
            FirstName = "Sistem",
            LastName = "Rektör",
            UserType = "AlfaAdmin",
            FacultyId = null,
            DepartmentId = null,
            IsActive = true,
            IsEmailVerified = true,
            ForcePasswordChange = true, // İlk girişte şifre değişimi zorunlu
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
