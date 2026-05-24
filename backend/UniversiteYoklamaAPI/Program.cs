using AspNetCoreRateLimit;
using BCrypt.Net; // SeedData iÃ§in eklendi
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using Serilog;
using Serilog.Sinks.ApplicationInsights.TelemetryConverters;
using System.Diagnostics;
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
using UniversiteYoklamaAPI.Telemetry;
using OfficeOpenXml;
using Fido2NetLib;
using Quartz;

ExcelPackage.License.SetNonCommercialOrganization("Malatya Turgut Ozal Universitesi");
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

// ─── Serilog: configure before WebApplication.CreateBuilder so startup errors are also logged ───
// T+4.7: Conditional ApplicationInsights sink — config'te connection string varsa eklenir,
// yoksa file + console ile devam (optional sink pattern).
var bootstrapConfig = new ConfigurationBuilder()
    .AddJsonFile("appsettings.json", optional: false)
    .AddJsonFile($"appsettings.{Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production"}.json", optional: true)
    .AddEnvironmentVariables()
    .Build();
var appInsightsConnectionString = bootstrapConfig["ApplicationInsights:ConnectionString"];

var loggerConfig = new LoggerConfiguration()
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft", Serilog.Events.LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.EntityFrameworkCore", Serilog.Events.LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .Enrich.With(new UniversiteYoklamaAPI.Logging.PiiRedactionEnricher())
    .WriteTo.Console(
        outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}")
    .WriteTo.File(
        path: "Logs/backend-.log",
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: 30,
        outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Message:lj}{NewLine}{Exception}");

if (!string.IsNullOrEmpty(appInsightsConnectionString) && !appInsightsConnectionString.Contains("TO_BE_SET"))
{
    var telemetryConfig = new Microsoft.ApplicationInsights.Extensibility.TelemetryConfiguration
    {
        ConnectionString = appInsightsConnectionString,
    };
    loggerConfig = loggerConfig.WriteTo.ApplicationInsights(telemetryConfig, TelemetryConverter.Traces);
}

Log.Logger = loggerConfig.CreateLogger();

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
    // Tüm DateTime alanlarını UTC ("Z" suffix) olarak serialize et — EF Core'dan
    // Kind=Unspecified olarak gelen değerleri de UTC varsayarak frontend'in
    // local time mismatch yaşamasını önler ("3 saat önce" bug fix).
    options.JsonSerializerOptions.Converters.Add(new UniversiteYoklamaAPI.Json.UtcDateTimeConverter());
    options.JsonSerializerOptions.Converters.Add(new UniversiteYoklamaAPI.Json.UtcNullableDateTimeConverter());
});

// Use our ValidateModelStateFilter instead of default 400 auto-response
builder.Services.Configure<Microsoft.AspNetCore.Mvc.ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});

// Database
var dbConnectionString = Environment.GetEnvironmentVariable("DB_CONNECTION_STRING")
    ?? builder.Configuration.GetConnectionString("DefaultConnection")!;

builder.Services.AddDbContextPool<ApplicationDbContext>(options =>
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
}, poolSize: 1024);

// T+2.9: Trusted proxy whitelist — X-Real-IP / X-Forwarded-For sadece bilinen reverse proxy'lerden kabul edilir.
// appsettings.Production.json'da `TrustedProxies` array ile reverse proxy IP'leri tanımlanır.
// Whitelist boşsa default ASP.NET davranışı (sadece localhost trusted) korunur.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

    var trustedProxies = builder.Configuration.GetSection("TrustedProxies").Get<string[]>() ?? Array.Empty<string>();
    if (trustedProxies.Length > 0)
    {
        options.KnownProxies.Clear();
        options.KnownNetworks.Clear();
        foreach (var ip in trustedProxies)
        {
            if (System.Net.IPAddress.TryParse(ip, out var parsed))
            {
                options.KnownProxies.Add(parsed);
            }
        }
    }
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
        // Backup code login: brute force koruması (8-char kod, 32-char alfabe)
        new RateLimitRule
        {
            Endpoint = "POST:/api/auth/login-with-backup-code",
            Period = "15m",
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
        },
        // H4: Threat report endpoint — per-IP spam koruma (RASP false positive yağmuru)
        new RateLimitRule
        {
            Endpoint = "POST:/api/security/threat-report",
            Period = "1m",
            Limit = 10
        },
        new RateLimitRule
        {
            Endpoint = "POST:/api/security/threat-report",
            Period = "1h",
            Limit = 60
        },
        // KVKK kişisel veri dışa aktarımı — veri sahibi erişim talebi sık olmaz,
        // kütlesel export DoS'unu engellemek için saatte 5 ile sınırlı.
        new RateLimitRule
        {
            Endpoint = "GET:/api/data-export/my-data",
            Period = "1h",
            Limit = 5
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

if (secret.Length < 32)
{
    throw new InvalidOperationException(
        $"JWT Secret must be at least 32 characters (current: {secret.Length}). " +
        "NIST SP 800-131A requires 256-bit minimum for HS256. " +
        "Generate via: openssl rand -base64 64");
}

var key = Encoding.UTF8.GetBytes(secret);

// âœ… SECURITY FIX #5: Validate email settings in production (env var öncelikli)
if (builder.Environment.IsProduction())
{
    var emailSettings = builder.Configuration.GetSection("EmailSettings");
    var smtpUser = Environment.GetEnvironmentVariable("SMTP_USER") ?? emailSettings["SmtpUser"];
    var smtpPassword = Environment.GetEnvironmentVariable("SMTP_PASSWORD") ?? emailSettings["SmtpPassword"];

    static bool IsPlaceholder(string? value) =>
        string.IsNullOrEmpty(value) ||
        value.Contains("YOUR_", StringComparison.OrdinalIgnoreCase) ||
        value.Contains("GMAIL_ADDRESS", StringComparison.OrdinalIgnoreCase) ||
        value.Contains("APP_PASSWORD", StringComparison.OrdinalIgnoreCase) ||
        value.Contains("TO_BE_SET", StringComparison.OrdinalIgnoreCase);

    if (IsPlaceholder(smtpUser) || IsPlaceholder(smtpPassword))
    {
        throw new InvalidOperationException(
            "Email settings contain placeholder values. " +
            "Set SMTP_USER and SMTP_PASSWORD environment variables before deploying to production.");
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

    // Mobil device-binding için sınırlı kapsamlı tempToken policy'si
    // tempToken JWT'sinde scope=device-binding claim'i bulunmalı
    options.AddPolicy("DeviceBindingScope", policy =>
        policy.RequireClaim("scope", "device-binding"));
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

// Phase 4: Hardware Attestation Service (singleton — memory cache challenge yönetir)
builder.Services.AddSingleton<IAttestationService, AttestationService>();

// Phase 9: Risk Scoring (scoped — DbContext kullanır)
builder.Services.AddScoped<IDeviceRiskScoreService, DeviceRiskScoreService>();

// HttpContextAccessor — AuthService X-Device-Fingerprint header okuması için
builder.Services.AddHttpContextAccessor();

// Services (ï¿½lk versiyondaki arayï¿½z (interface) tabanlï¿½ kayï¿½tlar korundu)
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
builder.Services.AddScoped<IThreatEventService, ThreatEventService>();
builder.Services.AddScoped<IAttendanceService, AttendanceService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IReportAuthorizationService, ReportAuthorizationService>();
builder.Services.AddScoped<UniversiteYoklamaAPI.Services.Reports.IReportExportService, UniversiteYoklamaAPI.Services.Reports.ReportExportService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IScheduleService, ScheduleService>();
builder.Services.AddScoped<IScheduleConflictService, ScheduleConflictService>();
builder.Services.AddScoped<ILocationService, LocationService>();
builder.Services.AddScoped<ReportService>(); // Concrete ReportService (ilk versiyonda vardï¿½)
builder.Services.AddHostedService<SessionFinalizationService>(); // Hosted service (ilk versiyonda vardï¿½)
builder.Services.AddHostedService<WebAuthnCleanupService>(); // Cleanup expired challenges & device requests
builder.Services.AddHostedService<DPoPNonceCleanupService>(); // T+2.2: Memory replay store active cleanup (5dk interval)
builder.Services.AddHostedService<UniversiteYoklamaAPI.Services.Jobs.FileCleanupBackgroundService>(); // Orphan ExcuseFile + DeviceChangeRequestFile cleanup (24h)
builder.Services.AddSingleton<AuditLogBatchProcessor>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<AuditLogBatchProcessor>());
builder.Services.AddSingleton<AttendanceAttemptBatchProcessor>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<AttendanceAttemptBatchProcessor>());
builder.Services.AddScoped<IRoleManagementService, RoleManagementService>();
builder.Services.AddScoped<ISuperAdminService, SuperAdminService>();
builder.Services.AddScoped<IAlfaAdminService, AlfaAdminService>();
builder.Services.AddScoped<IDeviceService, DeviceService>();
builder.Services.AddScoped<IDeviceChangeRequestService, DeviceChangeRequestService>();
builder.Services.AddScoped<IAbsenceLimitService, AbsenceLimitService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<ISchedulePlannerService, SchedulePlannerService>();
builder.Services.AddScoped<UniversiteYoklamaAPI.Services.Validators.ISemesterValidator, UniversiteYoklamaAPI.Services.Validators.SemesterValidator>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IExamSessionService, ExamSessionService>();
builder.Services.AddScoped<DataAnonymizationService>();
builder.Services.AddSingleton<DataExportPdfService>();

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

    // Phase 8: AutoBlockSuspiciousDevicesJob — her saat başı, son 24sa içinde 3+ block-threat olan cihazları auto-block
    var autoBlockKey = new JobKey("AutoBlockSuspiciousDevicesJob");
    q.AddJob<AutoBlockSuspiciousDevicesJob>(opts => opts.WithIdentity(autoBlockKey));
    q.AddTrigger(opts => opts
        .ForJob(autoBlockKey)
        .WithIdentity("AutoBlockSuspiciousDevicesJob-Trigger")
        .WithCronSchedule("0 0 * * * ?"));

    var threatArchiveKey = new JobKey("ThreatEventArchiveJob");
    q.AddJob<ThreatEventArchiveJob>(opts => opts.WithIdentity(threatArchiveKey));
    q.AddTrigger(opts => opts
        .ForJob(threatArchiveKey)
        .WithIdentity("ThreatEventArchiveJob-Trigger")
        .WithCronSchedule("0 30 4 ? * SUN", x => x.InTimeZone(TimeZoneInfo.Utc)));

    var failedAbsenceKey = new JobKey("FailedByAbsenceUpdateJob");
    q.AddJob<FailedByAbsenceUpdateJob>(opts => opts.WithIdentity(failedAbsenceKey));
    q.AddTrigger(opts => opts
        .ForJob(failedAbsenceKey)
        .WithIdentity("FailedByAbsenceUpdateJob-Trigger")
        .WithCronSchedule("0 30 2 * * ?", x => x.InTimeZone(TimeZoneInfo.Utc)));

    var notifRetentionKey = new JobKey("NotificationRetentionJob");
    q.AddJob<NotificationRetentionJob>(opts => opts.WithIdentity(notifRetentionKey));
    q.AddTrigger(opts => opts
        .ForJob(notifRetentionKey)
        .WithIdentity("NotificationRetentionJob-Trigger")
        .WithCronSchedule("0 0 3 * * ?", x => x.InTimeZone(TimeZoneInfo.Utc)));
});
builder.Services.AddQuartzHostedService(q => q.WaitForJobsToComplete = true);

// SignalR — real-time attendance updates for teacher's active session page
builder.Services.AddSignalR(options =>
{
    options.MaximumReceiveMessageSize = 32 * 1024; // 32 KB
    options.EnableDetailedErrors = builder.Environment.IsDevelopment();
});

builder.Services.AddHealthChecks()
    .AddCheck<UniversiteYoklamaAPI.HealthChecks.DatabaseHealthCheck>("database",
        tags: new[] { "live", "ready" })
    .AddCheck<UniversiteYoklamaAPI.HealthChecks.RedisHealthCheck>("redis",
        tags: new[] { "ready" })
    .AddCheck<UniversiteYoklamaAPI.HealthChecks.FcmHealthCheck>("fcm",
        tags: new[] { "ready" })
    .AddCheck<UniversiteYoklamaAPI.HealthChecks.ApplicationReadyCheck>("application",
        tags: new[] { "ready" });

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

// ─────────────────────────────────────────────────────────────────────────────
// DPoP (RFC 9449) — Distributed cache backed
// ─────────────────────────────────────────────────────────────────────────────
// Production multi-instance deployment için Redis önerilir.
// appsettings.Production.json veya env var ile etkinleştirilir:
//
//   {
//     "Redis": {
//       "ConnectionString": "your-redis-host:6379,password=...,ssl=True"
//     }
//   }
//
// veya env var:  REDIS_CONNECTION_STRING=redis://...
//
// Aşağıdaki kontrol: production'da Redis varsa kullan, yoksa in-memory fallback.
var redisConnection = Environment.GetEnvironmentVariable("REDIS_CONNECTION_STRING")
    ?? builder.Configuration["Redis:ConnectionString"];

if (builder.Environment.IsProduction() && string.IsNullOrWhiteSpace(redisConnection))
{
    throw new InvalidOperationException(
        "[Security/Scale] REDIS_CONNECTION_STRING is REQUIRED in Production. " +
        "Multi-instance backend without Redis causes: cross-instance DPoP nonce replay, " +
        "rate-limit bypass via round-robin, and OutputCache misses. " +
        "Set the REDIS_CONNECTION_STRING env var or Redis:ConnectionString config.");
}

if (!string.IsNullOrEmpty(redisConnection))
{
    builder.Services.AddStackExchangeRedisCache(options =>
    {
        options.Configuration = redisConnection;
        options.InstanceName = "MtuYoklama:";
    });
    Log.Information("DPoP store: Redis (multi-instance ready) — {Endpoint}",
        redisConnection.Split(',')[0]);
}
else
{
    builder.Services.AddDistributedMemoryCache();
    Log.Information("DPoP store: in-memory (single-instance dev/test only)");
}

builder.Services.AddSingleton<MemoryDPoPReplayStore>();
builder.Services.AddSingleton<IDPoPReplayStore, DistributedDPoPReplayStore>();

// ─────────────────────────────────────────────────────────────────────────────
// M1: Push Notification Service (FCM/APNs via Firebase Admin SDK)
// ─────────────────────────────────────────────────────────────────────────────
// Configuration:
//   appsettings.json "Firebase:CredentialsFile": "path/to/service-account.json"
//   veya env var: GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
//
// Service account JSON nasıl alınır:
//   Firebase Console → Project Settings → Service accounts → Generate new private key
//
// Credentials yoksa service no-op modda çalışır (development friendly).
builder.Services.AddScoped<IPushNotificationService, FcmPushNotificationService>();

// ─────────────────────────────────────────────────────────────────────────────
// Security:StrictMode — production hardening flag
// ─────────────────────────────────────────────────────────────────────────────
// true → AppCheck/AttestationService cihaz integrity'sini ZORUNLU kılar
//        (software-only DPoP key, MEETS_DEVICE_INTEGRITY ≠ true → 401)
// false (dev default) → log warning, ama isteği geçir
//
// Production değer: appsettings.Production.json veya env var:
//   { "Security": { "StrictMode": true } }
//   ENV: SECURITY__STRICTMODE=true
var strictMode = builder.Configuration.GetValue<bool>("Security:StrictMode", false);
if (builder.Environment.IsProduction() && !strictMode)
{
    Log.Warning("GUVENLIK: Security:StrictMode=false — production'da true önerilir " +
                "(software-only DPoP key, jailbroken cihazlar reddedilmiyor)");
}


builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(new[]
    {
        "application/json",
        "application/javascript",
        "text/css",
        "text/html",
        "image/svg+xml",
    });
});
builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = System.IO.Compression.CompressionLevel.Fastest);
builder.Services.Configure<GzipCompressionProviderOptions>(o => o.Level = System.IO.Compression.CompressionLevel.Fastest);

builder.Services.AddOutputCache(options =>
{
    options.AddBasePolicy(b => b.Expire(TimeSpan.FromSeconds(30)));
    options.AddPolicy("AuthScoped30s", b => b
        .Expire(TimeSpan.FromSeconds(30))
        .SetVaryByHeader("Authorization", "X-Client-Platform")
        .Tag("auth-scoped"));
    options.AddPolicy("Public5Min", b => b
        .Expire(TimeSpan.FromMinutes(5))
        .Tag("public-static"));
    options.AddPolicy("Public1Hour", b => b
        .Expire(TimeSpan.FromHours(1))
        .Tag("public-static", "schedule"));
    options.AddPolicy("LiveSession5s", b => b
        .Expire(TimeSpan.FromSeconds(5))
        .SetVaryByHeader("Authorization")
        .SetVaryByRouteValue("sessionId")
        .Tag("live-session"));
    options.AddPolicy("ReportDashboard30s", b => b
        .Expire(TimeSpan.FromSeconds(30))
        .SetVaryByHeader("Authorization")
        .Tag("reports", "reports-dashboard"));
    options.AddPolicy("ReportSummary60s", b => b
        .Expire(TimeSpan.FromSeconds(60))
        .SetVaryByHeader("Authorization")
        .Tag("reports"));
    options.AddPolicy("ReportExam120s", b => b
        .Expire(TimeSpan.FromSeconds(120))
        .SetVaryByHeader("Authorization")
        .Tag("reports", "reports-exam"));
});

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

// ─────────────────────────────────────────────────────────────────────────────
// OpenTelemetry — Traces + Metrics (B4.1)
// ─────────────────────────────────────────────────────────────────────────────
builder.Services.AddSingleton<AppMetrics>();

var otelResourceBuilder = ResourceBuilder.CreateDefault()
    .AddService(
        serviceName: "MtuYoklama.Api",
        serviceVersion: "1.0.0",
        serviceInstanceId: Environment.MachineName);

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing
        .SetResourceBuilder(otelResourceBuilder)
        .AddSource(AppMetrics.ActivitySourceName)
        .AddAspNetCoreInstrumentation(opts =>
        {
            opts.RecordException = true;
            opts.Filter = ctx =>
                !ctx.Request.Path.StartsWithSegments("/metrics") &&
                !ctx.Request.Path.StartsWithSegments("/health") &&
                !ctx.Request.Path.StartsWithSegments("/hubs");
        })
        .AddHttpClientInstrumentation(opts => opts.RecordException = true)
        .AddEntityFrameworkCoreInstrumentation(opts =>
        {
            opts.SetDbStatementForText = !builder.Environment.IsProduction();
            opts.SetDbStatementForStoredProcedure = true;
        }))
    .WithMetrics(metrics => metrics
        .SetResourceBuilder(otelResourceBuilder)
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddRuntimeInstrumentation()
        .AddMeter(AppMetrics.MeterName)
        .AddPrometheusExporter());

var app = builder.Build();

// Semester modeline dinamik zaman sağlayıcı ata
var timeService = app.Services.GetRequiredService<ISystemTimeService>();
Semester.CurrentTimeProvider = () => timeService.GetNow();

// T+2.9: Forwarded headers — reverse proxy whitelist'inden gelen X-Real-IP/X-Forwarded-For trust et.
// Pipeline'ın EN BAŞINDA olmalı; rate limiter ve audit log gerçek client IP'sini görsün.
app.UseForwardedHeaders();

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

            // Client'ın istediği header'ları yansıt (ASP.NET Core AllowAnyHeader davranışı).
            // Yeni X-Device-* telemetri header'ları için hardcoded listeye eklemek gerekmesin diye.
            var requestedHeaders = context.Request.Headers["Access-Control-Request-Headers"].ToString();
            context.Response.Headers.Append("Access-Control-Allow-Headers",
                string.IsNullOrWhiteSpace(requestedHeaders)
                    ? "Content-Type, Authorization, DPoP, X-Correlation-Id, X-API-Version, X-Client-Platform"
                    : requestedHeaders);

            context.Response.Headers.Append("Access-Control-Allow-Credentials", "true");
            context.Response.Headers.Append("Access-Control-Max-Age", "86400");
            // Cache poisoning'i önlemek için Vary — farklı header isteyen client'lar farklı cache entry'si alır
            context.Response.Headers.Append("Vary", "Origin, Access-Control-Request-Headers");
            return;
        }
    }
    await next();
});

// Global exception handler — catches unhandled exceptions and returns a consistent JSON error response.
// Never leaks ex.Message to clients (CWE-209). Uses correlation ID so ops can trace via Serilog.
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

        var correlationId = context.TraceIdentifier;
        var message = $"Sunucu hatası oluştu. Referans: {correlationId}";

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

app.UseResponseCompression();

// Host header validation — UseCors sonrası, UseAuthentication öncesi.
// Defense-in-depth: AllowedHosts whitelist dışı host'lar 400 reject (explicit logging).
app.UseMiddleware<HostHeaderValidationMiddleware>();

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

app.UseStaticFiles(new StaticFileOptions
{
    ServeUnknownFileTypes = true,
    DefaultContentType = "application/json",
    OnPrepareResponse = ctx =>
    {
        var path = ctx.Context.Request.Path.Value ?? string.Empty;
        if (path.EndsWith("/.well-known/apple-app-site-association", StringComparison.OrdinalIgnoreCase) ||
            path.EndsWith("/.well-known/assetlinks.json", StringComparison.OrdinalIgnoreCase))
        {
            ctx.Context.Response.Headers["Content-Type"] = "application/json";
            ctx.Context.Response.Headers["Cache-Control"] = "public, max-age=3600";
        }
    }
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

// Firebase App Check validation — mobile client attestation (after authentication, before DPoP)
app.UseMiddleware<AppCheckValidationMiddleware>();

// DPoP validation: Authorization: DPoP scheme doğrulaması (Bearer geriye uyumlu)
app.UseMiddleware<DPoPValidationMiddleware>();

// Token version validation middleware
// This must be placed AFTER UseAuthentication() and BEFORE UseAuthorization()
app.UseMiddleware<TokenVersionValidationMiddleware>();

app.UseAuthorization();

app.UseOutputCache();

// Controllers
app.MapControllers();

// Prometheus metrics scrape endpoint — /metrics (auth-free, firewall-protected in prod)
app.MapPrometheusScrapingEndpoint("/metrics");

// SignalR Hub endpoint
app.MapHub<AttendanceHub>("/hubs/attendance");
app.MapHub<DeviceHub>("/hubs/devices");
app.MapHub<NotificationHub>("/hubs/notifications");

// Kubernetes-compliant health probes
static Task WriteHealthCheckResponse(HttpContext httpContext, Microsoft.Extensions.Diagnostics.HealthChecks.HealthReport report)
{
    httpContext.Response.ContentType = "application/json";
    var payload = new
    {
        status = report.Status.ToString(),
        totalDurationMs = report.TotalDuration.TotalMilliseconds,
        entries = report.Entries.ToDictionary(
            kv => kv.Key,
            kv => new
            {
                status = kv.Value.Status.ToString(),
                description = kv.Value.Description,
                durationMs = kv.Value.Duration.TotalMilliseconds,
                tags = kv.Value.Tags
            })
    };
    return httpContext.Response.WriteAsync(System.Text.Json.JsonSerializer.Serialize(payload));
}

app.MapHealthChecks("/health/live", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("live"),
    ResponseWriter = WriteHealthCheckResponse,
    AllowCachingResponses = false,
});

app.MapHealthChecks("/health/ready", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready"),
    ResponseWriter = WriteHealthCheckResponse,
    AllowCachingResponses = false,
});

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
    var sw = Stopwatch.StartNew();

    var adminAlreadySeeded = context.Users
        .AsNoTracking()
        .Any(u => u.Email == "admin@ozal.edu.tr");

    if (!adminAlreadySeeded)
    {
        var adminSeedPassword = Environment.GetEnvironmentVariable("ADMIN_SEED_PASSWORD") ?? "Admin123";
        var alfaAdminSeedPassword = Environment.GetEnvironmentVariable("ALFAADMIN_SEED_PASSWORD") ?? "Rektor123";
        var superAdminSeedPassword = Environment.GetEnvironmentVariable("SUPERADMIN_SEED_PASSWORD") ?? "Dekan123";
        var teacherSeedPassword = Environment.GetEnvironmentVariable("TEACHER_SEED_PASSWORD") ?? "Ogretmen123";

        var isProduction = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Production";
        if (isProduction)
        {
            if (Environment.GetEnvironmentVariable("ADMIN_SEED_PASSWORD") == null)
                Log.Warning("GUVENLIK: ADMIN_SEED_PASSWORD env var ayarlanmamis. Varsayilan sifre kullaniliyor!");
            if (Environment.GetEnvironmentVariable("ALFAADMIN_SEED_PASSWORD") == null)
                Log.Warning("GUVENLIK: ALFAADMIN_SEED_PASSWORD env var ayarlanmamis. Varsayilan sifre kullaniliyor!");
            if (Environment.GetEnvironmentVariable("SUPERADMIN_SEED_PASSWORD") == null)
                Log.Warning("GUVENLIK: SUPERADMIN_SEED_PASSWORD env var ayarlanmamis. Varsayilan sifre kullaniliyor!");
            if (Environment.GetEnvironmentVariable("TEACHER_SEED_PASSWORD") == null)
                Log.Warning("GUVENLIK: TEACHER_SEED_PASSWORD env var ayarlanmamis. Varsayilan sifre kullaniliyor!");
        }

        var superAdminSeeds = new[]
        {
            (1,  "dekan.muhendislik@ozal.edu.tr",      "Mühendislik ve Doğa Bilimleri",     "Dekanı", "Dekan"),
            (2,  "dekan.saglik@ozal.edu.tr",            "Sağlık Bilimleri",                   "Dekanı", "Dekan"),
            (3,  "dekan.sanat@ozal.edu.tr",             "Sanat, Tasarım ve Mimarlık",         "Dekanı", "Dekan"),
            (4,  "dekan.sosyal@ozal.edu.tr",            "Sosyal ve Beşeri Bilimler",          "Dekanı", "Dekan"),
            (5,  "dekan.tip@ozal.edu.tr",               "Tıp",                                 "Dekanı", "Dekan"),
            (6,  "dekan.ziraat@ozal.edu.tr",            "Ziraat",                              "Dekanı", "Dekan"),
            (7,  "mudur.yabancidiller@ozal.edu.tr",     "Yabancı Diller Yüksekokulu",         "Müdürü", "Müdür"),
            (8,  "mudur.sivilhavacilik@ozal.edu.tr",    "Sivil Havacılık Yüksekokulu",        "Müdürü", "Müdür"),
            (9,  "mudur.akcadag@ozal.edu.tr",           "Akçadağ MYO",                        "Müdürü", "Müdür"),
            (10, "mudur.arapgir@ozal.edu.tr",           "Arapgir MYO",                        "Müdürü", "Müdür"),
            (11, "mudur.battalgazi@ozal.edu.tr",        "Battalgazi MYO",                     "Müdürü", "Müdür"),
            (12, "mudur.darende@ozal.edu.tr",           "Darende Bekir Ilıcak MYO",           "Müdürü", "Müdür"),
            (13, "mudur.dogansehir@ozal.edu.tr",        "Doğanşehir Vahap Küçük MYO",         "Müdürü", "Müdür"),
            (14, "mudur.hekimhan@ozal.edu.tr",          "Hekimhan Mehmet Emin Sungur MYO",    "Müdürü", "Müdür"),
            (15, "mudur.kale@ozal.edu.tr",              "Kale Turizm ve Otel İşletmeciliği MYO", "Müdürü", "Müdür"),
            (16, "mudur.saglikhizmetleri@ozal.edu.tr",  "Sağlık Hizmetleri MYO",              "Müdürü", "Müdür"),
            (17, "mudur.yesilyurt@ozal.edu.tr",         "Yeşilyurt MYO",                      "Müdürü", "Müdür"),
        };

        var teacherSeeds = new[]
        {
            ("murat.said@ozal.edu.tr", "Murat", "Said", 1, 1),
        };

        var adminHashTask = Task.Run(() => BCrypt.Net.BCrypt.HashPassword(adminSeedPassword));
        var alfaHashTask = Task.Run(() => BCrypt.Net.BCrypt.HashPassword(alfaAdminSeedPassword));
        var superHashTask = Task.Run(() => BCrypt.Net.BCrypt.HashPassword(superAdminSeedPassword));
        var teacherHashTask = Task.Run(() => BCrypt.Net.BCrypt.HashPassword(teacherSeedPassword));

        Task.WaitAll(adminHashTask, alfaHashTask, superHashTask, teacherHashTask);

        var adminHash = adminHashTask.Result;
        var alfaAdminHash = alfaHashTask.Result;
        var superAdminHash = superHashTask.Result;
        var teacherHash = teacherHashTask.Result;

        var existingEmails = context.Users
            .AsNoTracking()
            .Where(u => u.UserType == "Admin" || u.UserType == "AlfaAdmin" || u.UserType == "SuperAdmin" || u.UserType == "Teacher")
            .Select(u => u.Email)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var nowUtc = DateTime.UtcNow;
        var pendingUsers = new List<User>();

        if (!existingEmails.Contains("admin@ozal.edu.tr"))
        {
            pendingUsers.Add(new User
            {
                Email = "admin@ozal.edu.tr",
                PasswordHash = adminHash,
                FirstName = "Admin",
                LastName = "Danisman",
                UserType = "Admin",
                FacultyId = 1,
                DepartmentId = 1,
                IsActive = true,
                IsEmailVerified = true,
                ForcePasswordChange = true,
                CreatedDate = nowUtc,
                UpdatedDate = nowUtc
            });
        }

        if (!existingEmails.Contains("rektor@ozal.edu.tr"))
        {
            pendingUsers.Add(new User
            {
                Email = "rektor@ozal.edu.tr",
                PasswordHash = alfaAdminHash,
                FirstName = "Sistem",
                LastName = "Rektör",
                UserType = "AlfaAdmin",
                FacultyId = null,
                DepartmentId = null,
                IsActive = true,
                IsEmailVerified = true,
                ForcePasswordChange = true,
                CreatedDate = nowUtc,
                UpdatedDate = nowUtc
            });
        }

        var newSuperAdmins = new List<(int FacultyId, User User)>();
        foreach (var (facultyId, email, firstName, lastName, _) in superAdminSeeds)
        {
            if (existingEmails.Contains(email)) continue;

            var dean = new User
            {
                Email = email,
                PasswordHash = superAdminHash,
                FirstName = firstName,
                LastName = lastName,
                UserType = "SuperAdmin",
                FacultyId = facultyId,
                DepartmentId = null,
                IsActive = true,
                IsEmailVerified = true,
                ForcePasswordChange = true,
                CreatedDate = nowUtc,
                UpdatedDate = nowUtc
            };
            pendingUsers.Add(dean);
            newSuperAdmins.Add((facultyId, dean));
        }

        foreach (var (email, firstName, lastName, facultyId, departmentId) in teacherSeeds)
        {
            if (existingEmails.Contains(email)) continue;

            pendingUsers.Add(new User
            {
                Email = email,
                PasswordHash = teacherHash,
                FirstName = firstName,
                LastName = lastName,
                UserType = "Teacher",
                FacultyId = facultyId,
                DepartmentId = departmentId,
                IsActive = true,
                IsEmailVerified = true,
                ForcePasswordChange = true,
                CreatedDate = nowUtc,
                UpdatedDate = nowUtc
            });
        }

        if (pendingUsers.Count > 0)
        {
            context.Users.AddRange(pendingUsers);
            context.SaveChanges();
        }

        if (newSuperAdmins.Count > 0)
        {
            var facultyIds = newSuperAdmins.Select(s => s.FacultyId).ToList();
            var faculties = context.Faculties
                .Where(f => facultyIds.Contains(f.Id))
                .ToList();

            var deanByFaculty = newSuperAdmins.ToDictionary(s => s.FacultyId, s => s.User);

            foreach (var faculty in faculties)
            {
                if (deanByFaculty.TryGetValue(faculty.Id, out var dean) && faculty.DeanId != dean.Id)
                {
                    faculty.DeanId = dean.Id;
                }
            }

            if (context.ChangeTracker.HasChanges())
            {
                context.SaveChanges();
            }
        }

        sw.Stop();
        Log.Information("SEED: {Count} kullanici {Ms}ms'de seed edildi (BCrypt parallel + batched SaveChanges)",
            pendingUsers.Count, sw.ElapsedMilliseconds);
    }
    else
    {
        sw.Stop();
        Log.Information("SEED: Admin user mevcut — user seed iptal (idempotent skip, {Ms}ms)", sw.ElapsedMilliseconds);
    }

    var advisorUsers = context.Users.Where(u => u.UserType == "Advisor").ToList();
    foreach (var user in advisorUsers)
    {
        user.UserType = "Admin";
        if (!user.DepartmentId.HasValue)
        {
            user.DepartmentId = 1;
            user.FacultyId = 1;
        }
    }

    if (advisorUsers.Count > 0)
    {
        context.SaveChanges();
    }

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
