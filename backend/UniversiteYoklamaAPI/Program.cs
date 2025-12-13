using BCrypt.Net; // SeedData için eklendi
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Logging;
using UniversiteYoklamaAPI.Models; // SeedData için eklendi
using UniversiteYoklamaAPI.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();

// Database
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secret = jwtSettings["Secret"];
if (string.IsNullOrEmpty(secret))
{
    throw new ArgumentNullException("JWT Secret not configured");
}
var key = Encoding.ASCII.GetBytes(secret);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = builder.Environment.IsProduction();
    // options.RequireHttpsMetadata = false; // Bu sat�r bir �ncekini ge�ersiz k�l�yor, production durumuna g�re ayarland�
    options.SaveToken = true;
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
});

// G�NCELLEND� (�kinci versiyondan Yetkilendirme Politikalar� eklendi)
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy =>
        policy.RequireRole("Admin"));

    options.AddPolicy("TeacherOnly", policy =>
        policy.RequireRole("Teacher"));

    options.AddPolicy("StudentOnly", policy =>
        policy.RequireRole("Student"));

    options.AddPolicy("AdminOrTeacher", policy =>
        policy.RequireRole("Admin", "Teacher"));

    options.AddPolicy("TeacherOrStudent", policy =>
        policy.RequireRole("Teacher", "Student"));

    options.AddPolicy("AllRoles", policy =>
        policy.RequireRole("Admin", "Teacher", "Student"));
});

// CORS (�lk versiyondaki config tabanl� yap� korundu)
var corsSettings = builder.Configuration.GetSection("CorsSettings");
builder.Services.AddCors(options =>
{
    options.AddPolicy("DefaultPolicy", policy =>
    {
        policy.WithOrigins(corsSettings.GetSection("AllowedOrigins").Get<string[]>() ?? new[] { "http://localhost:3000", "http://yoklama.ozal.edu.tr", "https://yoklama.ozal.edu.tr", "http://www.yoklama.ozal.edu.tr", "https://www.yoklama.ozal.edu.tr" })
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });

    // AllowAll policy for development
    options.AddPolicy("AllowAll",
        builder =>
        {
            builder.AllowAnyOrigin()
                   .AllowAnyMethod()
                   .AllowAnyHeader();
        });
});

// Services (�lk versiyondaki aray�z (interface) tabanl� kay�tlar korundu)
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IAttendanceService, AttendanceService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IScheduleService, ScheduleService>();
builder.Services.AddScoped<IScheduleConflictService, ScheduleConflictService>();
builder.Services.AddScoped<ILocationService, LocationService>();
builder.Services.AddScoped<ReportService>(); // Concrete ReportService (ilk versiyonda vard�)
builder.Services.AddHostedService<SessionFinalizationService>(); // Hosted service (ilk versiyonda vard�)


// Swagger/OpenAPI (�lk versiyondaki geli�mi� yap� korundu)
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

// Logging (�lk versiyondaki dosya loglama yap�s� korundu)
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();
// Add simple file logger (writes appended entries to Logs/backend.log)
var logFilePath = Path.Combine(builder.Environment.ContentRootPath, "Logs", "backend.log");
builder.Logging.AddProvider(new FileLoggerProvider(logFilePath, Microsoft.Extensions.Logging.LogLevel.Debug));

// SPA (React) dosyalar� i�in (�lk versiyondan)
builder.Services.AddSpaStaticFiles(configuration =>
{
    configuration.RootPath = "ClientApp/build"; // React build klas�r�
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "�niversite Yoklama API V1");
        c.RoutePrefix = string.Empty; // Swagger UI'yi root'ta g�ster
    });

    // Development'ta AllowAll CORS politikas�n� kullan
    app.UseCors("AllowAll");
}
else
{
    // Production'da DefaultPolicy kullan (�lk versiyondan)
    app.UseCors("DefaultPolicy");
}

app.UseHttpsRedirection();

// Statik dosya servisi i�in yap�land�rma (�lk versiyondan)
var provider = new FileExtensionContentTypeProvider();
provider.Mappings[".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
provider.Mappings[".doc"] = "application/msword";

// Uploads klas�r�n� kontrol et ve yoksa olu�tur (�lk versiyondan)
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
app.UseSpaStaticFiles(); // SPA i�in eklendi (�lk versiyondan)

// Authentication & Authorization
app.UseAuthentication();
app.UseAuthorization();

// Controllers
app.MapControllers();

// G�NCELLEND� (�kinci versiyondan SeedData mant��� eklendi)
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider; // ServiceProvider'� al
    var context = services.GetRequiredService<ApplicationDbContext>();
    try
    {
        context.Database.Migrate();

        // SeedData metodunu �a��r (�kinci versiyondan)
        SeedData(context);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Veritaban� migration VEYA seeding uygulan�rken hata olu�tu.");
    }
}

app.MapFallbackToFile("index.html"); // SPA Fallback (�lk versiyondan)

app.Run();

// EKLEND� (�kinci versiyondan SeedData metodu)
void SeedData(ApplicationDbContext context)
{
    // Ensure a default Admin user exists
    if (!context.Users.Any(u => u.UserType == "Admin"))
    {
        // Create default admin user (UserType set to Admin)
        var admin = new UniversiteYoklamaAPI.Models.User
        {
            Email = "admin@ozal.edu.tr",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin"),
            FirstName = "Admin",
            LastName = "Danisman",
            UserType = "Admin",
            FacultyId = 1, // M�hendislik Fak�ltesi
            DepartmentId = 1, // Bilgisayar M�hendisli�i
            IsActive = true,
            IsEmailVerified = true,
            CreatedDate = DateTime.Now,
            UpdatedDate = DateTime.Now
        };

        context.Users.Add(admin);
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
            user.DepartmentId = 1; // Default to Bilgisayar M�hendisli�i
            user.FacultyId = 1; // Default to M�hendislik Fak�ltesi
        }
    }

    if (advisorUsers.Any())
    {
        context.SaveChanges();
    }
}