using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Hubs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class AttendanceService : IAttendanceService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<AttendanceService> _logger;
        private readonly ILocationService _locationService;
        private readonly IScheduleConflictService _conflictService;
        private readonly ISystemTimeService _timeService;
        private readonly IHubContext<AttendanceHub> _hubContext;
        private readonly INotificationService _notificationService;
        private readonly byte[] _qrHmacKey;

        public AttendanceService(
            ApplicationDbContext context,
            ILogger<AttendanceService> logger,
            ILocationService locationService,
            IScheduleConflictService conflictService,
            ISystemTimeService timeService,
            IHubContext<AttendanceHub> hubContext,
            INotificationService notificationService,
            IConfiguration configuration)
        {
            _context = context;
            _logger = logger;
            _locationService = locationService;
            _conflictService = conflictService;
            _timeService = timeService;
            _hubContext = hubContext;
            _notificationService = notificationService;

            // QR HMAC secret'ı yükle — env var öncelikli, dev'de config fallback
            var hmacSecret = Environment.GetEnvironmentVariable("QR_HMAC_SECRET");
            if (string.IsNullOrEmpty(hmacSecret))
            {
                var env = configuration["ASPNETCORE_ENVIRONMENT"] ?? "Production";
                if (env == "Development")
                {
                    hmacSecret = configuration["AttendanceSettings:QrHmacSecret"];
                    if (!string.IsNullOrEmpty(hmacSecret))
                        logger.LogWarning("QR HMAC secret appsettings.json'dan okunuyor (yalnızca geliştirme ortamı).");
                }
            }
            if (string.IsNullOrEmpty(hmacSecret))
                throw new InvalidOperationException("QR HMAC secret yapılandırılmadı. QR_HMAC_SECRET ortam değişkenini veya appsettings.json'u (yalnızca geliştirme) ayarlayın.");
            _qrHmacKey = Encoding.UTF8.GetBytes(hmacSecret);
        }

        private DateTime GetLocalNow() => _timeService.GetNow();

        public async Task<AttendanceSessionDto> StartAttendanceSessionAsync(
    int courseId, int teacherId, int classroomId, int validityDurationMinutes)
        {
            var course = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                    .ThenInclude(ss => ss.Classroom)
                .FirstOrDefaultAsync(c => c.Id == courseId && c.TeacherId == teacherId && c.IsActive);

            if (course == null)
            {
                throw new ArgumentException("Ders bulunamadı veya yetkiniz yok.");
            }

            // Sınıf kontrolü
            var classroom = await _context.Classrooms.FindAsync(classroomId);
            if (classroom == null)
            {
                throw new ArgumentException("Sınıf bulunamadı.");
            }

            // Template saatleri yerel saat (Türkiye) olarak kaydedildiği için
            // karşılaştırmalarda yerel saat kullanıyoruz
            var localNow = GetLocalNow();
            var today = localNow.Date;
            var currentDayOfWeek = (int)localNow.DayOfWeek;
            // AttendanceSession oluştururken UTC kullanıyoruz (veritabanı tutarlılığı)
            var now = DateTime.UtcNow;

            // ═══════════════════════════════════════════════════════════════════════════════
            // DÖNEM KONTROLÜ - SessionTemplate oturumları için aktif dönem gerekir
            // SingleSession'lar dönem bağımsız çalışır
            // ═══════════════════════════════════════════════════════════════════════════════
            var currentSemester = await _context.Semesters
                .Where(s => s.IsCurrent && s.IsActive)
                .FirstOrDefaultAsync();

            // NOT: Dönem kontrolü, oturum tipi belirlendikten sonra yapılacak
            // Çünkü SingleSession'lar dönem bağımsız çalışmalı

            // Aktif oturum kontrolü - Aynı ders için bugün aktif oturum var mı?
            // AttendanceSession.StartTime/EndTime UTC olduğu için today ile karşılaştırırken UTC kullanıyoruz
            var existingSession = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.CourseId == courseId &&
                                         s.IsActive &&
                                         s.StartTime.Date == today &&
                                         s.EndTime > now);

            if (existingSession != null)
            {
                // Eğer zaten aktif oturum varsa, bunu döndür
                return new AttendanceSessionDto
                {
                    Id = existingSession.Id,
                    CourseId = course.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    ClassroomName = classroom.Name,
                    BuildingName = classroom.BuildingName,
                    SessionCode = existingSession.SessionCode,
                    QrCodeData = existingSession.QrCodeData,
                    StartTime = _timeService.ToLocalTime(existingSession.StartTime),
                    EndTime = _timeService.ToLocalTime(existingSession.EndTime),
                    ValidityDuration = existingSession.CodeValidityDuration,
                    IsActive = true,
                    AttendeeCount = existingSession.AttendanceRecords.Count,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    SessionType = existingSession.SessionType,
                    CanStartAttendance = false
                };
            }

            // Ders saatinde başlatma kontrolü (yerel saat ile)
            var currentTime = TimeOnly.FromDateTime(localNow);

            // ŞU ANDA HANGİ OTURUM AKTİF OLMALI?
            _logger.LogDebug("[StartSession] Searching for session - DayOfWeek: {DayOfWeek}, ClassroomId: {ClassroomId}, CurrentTime(Local): {CurrentTime:HH:mm}",
                currentDayOfWeek, classroomId, currentTime);
            _logger.LogDebug("[StartSession] Available Templates Count: {Count}", course.SessionTemplates.Count);

            foreach (var template in course.SessionTemplates)
            {
                _logger.LogDebug("[StartSession] Template - Id: {Id}, DayOfWeek: {DayOfWeek}, ClassroomId: {ClassroomId}, StartTime: {StartTime}, EndTime: {EndTime}, IsActive: {IsActive}",
                    template.Id, template.DayOfWeek, template.ClassroomId, template.StartTime, template.EndTime, template.IsActive);
            }

            // 1. SessionTemplate'lardan kontrol et - ŞU ANKİ SAATE EN YAKIN OTURUMU BUL
            var candidateTemplates = course.SessionTemplates
                .Where(st => st.IsActive &&
                            st.DayOfWeek == currentDayOfWeek &&
                            st.ClassroomId == classroomId)
                .Select(st => new
                {
                    Template = st,
                    StartTime = TimeOnly.FromTimeSpan(st.StartTime),
                    EndTime = TimeOnly.FromTimeSpan(st.EndTime),
                    EarliestStart = TimeOnly.FromTimeSpan(st.StartTime).AddMinutes(-15)
                })
                .ToList(); // İlk önce listeye çevir

            // Şimdi C# tarafında zaman karşılaştırması yap (gece yarısı geçişini düzgün ele al)
            var matchingTemplate = candidateTemplates
                .Where(x =>
                {
                    // Eğer earliestStart gece yarısını geçtiyse (ör: 23:55)
                    if (x.EarliestStart > x.EndTime)
                    {
                        // Şu anki saat ya EarliestStart'tan büyük VEYA EndTime'dan küçük olmalı
                        return (currentTime >= x.EarliestStart || currentTime <= x.EndTime);
                    }
                    else
                    {
                        // Normal durum: currentTime earliest ile end arasında
                        return (currentTime >= x.EarliestStart && currentTime <= x.EndTime);
                    }
                })
                .OrderBy(x => x.StartTime)
                .FirstOrDefault()?.Template;

            // 2. SingleSession'lardan kontrol et - ŞU ANKİ SAATE EN YAKIN OTURUMU BUL
            var matchingSingle = course.SingleSessions
                .Where(ss => ss.IsActive &&
                            ss.StartDateTime.Date == today &&
                            ss.ClassroomId == classroomId)
                .Select(ss => new
                {
                    Single = ss,
                    StartTime = TimeOnly.FromDateTime(ss.StartDateTime),
                    EndTime = TimeOnly.FromDateTime(ss.EndDateTime),
                    EarliestStart = TimeOnly.FromDateTime(ss.StartDateTime).AddMinutes(-15)
                })
                .Where(x => currentTime >= x.EarliestStart && currentTime <= x.EndTime)
                .OrderBy(x => x.StartTime)
                .FirstOrDefault()?.Single;
            bool canStart = false;
            DateTime sessionStart;
            DateTime sessionEnd;
            string sessionType;

            if (matchingTemplate != null)
            {
                // Template oturumu var
                var templateStartTime = TimeOnly.FromTimeSpan(matchingTemplate.StartTime);
                var templateEndTime = TimeOnly.FromTimeSpan(matchingTemplate.EndTime);

                // 30 dakika önceden başlatılabilir, ders saati geçtikten sonra da başlatılabilir
                var earliestStart = templateStartTime.AddMinutes(-30);

                canStart = currentTime >= earliestStart;
                sessionStart = today.Add(matchingTemplate.StartTime);
                sessionEnd = today.Add(matchingTemplate.EndTime);
                sessionType = matchingTemplate.SessionType;

                _logger.LogDebug("[StartSession] Template Found - StartTime: {StartTime:HH:mm}, EndTime: {EndTime:HH:mm}, EarliestStart: {EarliestStart:HH:mm}, CurrentTime: {CurrentTime:HH:mm}, CanStart: {CanStart}",
                    templateStartTime, templateEndTime, earliestStart, currentTime, canStart);

                if (!canStart)
                {
                    throw new InvalidOperationException(
                        $"Bu oturum için yoklama henüz başlatılamaz. " +
                        $"Oturum saati: {templateStartTime:HH\\:mm} - {templateEndTime:HH\\:mm}. " +
                        $"Yoklama oturumu başlamadan 30 dakika önce başlatılabilir. " +
                        $"Şu anki saat: {currentTime:HH\\:mm}");
                }
            }
            else if (matchingSingle != null)
            {
                // Single oturumu var
                var singleStartTime = TimeOnly.FromDateTime(matchingSingle.StartDateTime);
                var singleEndTime = TimeOnly.FromDateTime(matchingSingle.EndDateTime);

                var earliestStart = singleStartTime.AddMinutes(-30);

                canStart = currentTime >= earliestStart;
                sessionStart = matchingSingle.StartDateTime;
                sessionEnd = matchingSingle.EndDateTime;
                sessionType = matchingSingle.SessionType;

                if (!canStart)
                {
                    throw new InvalidOperationException(
                        $"Bu oturum için yoklama henüz başlatılamaz. " +
                        $"Oturum saati: {singleStartTime:HH\\:mm} - {singleEndTime:HH\\:mm}. " +
                        $"Yoklama oturumu başlamadan 30 dakika önce başlatılabilir. " +
                        $"Şu anki saat: {currentTime:HH\\:mm}");
                }
            }
            else
            {
                // Hiçbir oturum eşleşmedi
                throw new InvalidOperationException(
                    $"Bugün bu ders için seçilen sınıfta ({classroom.Name}) kayıtlı bir oturum bulunamadı. " +
                    "Lütfen doğru sınıfı seçtiğinizden ve oturumun bugün olduğundan emin olun.");
            }

            // ═══════════════════════════════════════════════════════════════════════════════
            // DÖNEM KONTROLÜ - SessionTemplate için aktif dönem ve tarih aralığı kontrolü
            // SingleSession'lar dönem bağımsız çalışır (matchingSingle != null ise atla)
            // ═══════════════════════════════════════════════════════════════════════════════
            int? semesterIdForSession = null;

            if (matchingTemplate != null)
            {
                // SessionTemplate oturumları için dönem kontrolü zorunlu
                if (currentSemester == null)
                {
                    throw new InvalidOperationException(
                        "Aktif bir dönem bulunmuyor. Yoklama başlatmak için sistem yöneticisinin bir dönem tanımlaması gerekiyor.");
                }

                // Dönem tarih aralığı kontrolü (yerel saat ile karşılaştırılır)
                if (localNow < currentSemester.StartDate || localNow > currentSemester.EndDate)
                {
                    throw new InvalidOperationException(
                        $"Dönem tarihleri dışındasınız. Aktif dönem: {currentSemester.Name} " +
                        $"({currentSemester.StartDate:dd.MM.yyyy} - {currentSemester.EndDate:dd.MM.yyyy})");
                }

                semesterIdForSession = currentSemester.Id;
            }
            // SingleSession için dönem kontrolü yok, dönem bağımsız çalışır

            // ═══════════════════════════════════════════════════════════════════════════════
            // ÇAKIŞMA KONTROLÜ - Aynı sınıfta/öğretmende başka aktif oturum var mı?
            // ═══════════════════════════════════════════════════════════════════════════════
            var conflictCheck = await _conflictService.CheckAttendanceSessionConflictAsync(
                teacherId, classroomId, sessionStart, sessionEnd, courseId);
            if (conflictCheck.HasConflict)
            {
                throw new InvalidOperationException(conflictCheck.Message);
            }

            // QR Kod ve session code oluştur (✅ Task 5: Collision check ile benzersiz)
            var sessionCode = await GenerateUniqueSessionCodeAsync();

            // Önce AttendanceSession'ı oluştur ve kaydet
            var attendanceSession = new AttendanceSession
            {
                CourseId = courseId,
                Course = course,
                ClassroomId = classroomId,
                Classroom = classroom,
                TeacherId = teacherId,
                Teacher = course.Teacher,
                SessionCode = sessionCode,
                QrCodeData = "", // Geçici, aşağıda güncellenecek
                StartTime = now,
                EndTime = now.AddMinutes(validityDurationMinutes),
                CodeValidityDuration = validityDurationMinutes,
                SessionType = sessionType,
                IsActive = true,
                SemesterId = semesterIdForSession // Dönem bilgisi (SingleSession için null)
            };

            _context.AttendanceSessions.Add(attendanceSession);
            await _context.SaveChangesAsync();

            // ŞİMDİ Session ID ve Course ID ile QR Data oluştur
            var qrData = GenerateQRData(attendanceSession.Id, courseId, sessionCode, attendanceSession.EndTime);
            attendanceSession.QrCodeData = qrData;

            await _context.SaveChangesAsync();

            // Notify enrolled students that session started (fire-and-forget)
            _ = NotifyEnrolledStudentsSessionStartedAsync(courseId, course.CourseName, course.CourseCode);

            return new AttendanceSessionDto
            {
                Id = attendanceSession.Id,
                CourseId = course.Id,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                ClassroomName = classroom.Name,
                BuildingName = classroom.BuildingName,
                SessionCode = sessionCode,
                QrCodeData = qrData,
                StartTime = _timeService.ToLocalTime(attendanceSession.StartTime),
                EndTime = _timeService.ToLocalTime(attendanceSession.EndTime),
                ValidityDuration = validityDurationMinutes,
                IsActive = true,
                AttendeeCount = 0,
                TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                SessionType = sessionType,
                CanStartAttendance = false
            };
        }

        private async Task NotifyEnrolledStudentsSessionStartedAsync(int courseId, string courseName, string courseCode)
        {
            try
            {
                var studentIds = await _context.StudentCourses
                    .Where(sc => sc.CourseId == courseId && sc.IsActive)
                    .Select(sc => sc.StudentId)
                    .ToListAsync();

                var tasks = studentIds.Select(studentId =>
                    _notificationService.CreateAsync(
                        studentId,
                        "SessionStarted",
                        "Yoklama Başlatıldı",
                        $"{courseCode} - {courseName} dersi için yoklama başlatıldı.",
                        "/attendance"));

                await Task.WhenAll(tasks);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to notify students for session start, courseId={CourseId}", courseId);
            }
        }

        // Yardımcı metodlar - Kriptografik olarak güvenli rastgele kod üretimi
        private string GenerateSessionCode()
        {
            const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
            var result = new char[6];
            for (int i = 0; i < result.Length; i++)
            {
                result[i] = chars[RandomNumberGenerator.GetInt32(chars.Length)];
            }
            return new string(result);
        }

        /// <summary>
        /// ✅ Task 5: Benzersiz SessionCode oluşturur (collision check ile)
        /// </summary>
        private async Task<string> GenerateUniqueSessionCodeAsync()
        {
            const int maxAttempts = 10;

            for (int attempt = 0; attempt < maxAttempts; attempt++)
            {
                var code = GenerateSessionCode();

                // Aktif sessionlarda bu kod var mı kontrol et
                var exists = await _context.AttendanceSessions
                    .AnyAsync(s => s.SessionCode == code && s.IsActive);

                if (!exists)
                {
                    return code;
                }

                _logger.LogWarning(
                    "SessionCode collision detected: {Code}, attempt {Attempt}/{MaxAttempts}",
                    code, attempt + 1, maxAttempts);
            }

            // 10 denemede benzersiz kod bulunamadı
            throw new InvalidOperationException(
                "Benzersiz oturum kodu oluşturulamadı. Lütfen tekrar deneyin.");
        }

        private string GenerateQRData(int sessionId, int courseId, string sessionCode, DateTime endTime)
        {
            // Minimal payload — sadece öğrenci tarafında gereken alanlar
            // Daha az veri = daha az yoğun QR = telefon kamerasıyla daha kolay okunur
            var data = new
            {
                SessionId = sessionId,
                SessionCode = sessionCode
            };

            var jsonOptions = new System.Text.Json.JsonSerializerOptions
            {
                PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase
            };

            // Payload JSON
            var payload = System.Text.Json.JsonSerializer.Serialize(data, jsonOptions);

            // HMAC-SHA256 imza
            using var hmac = new HMACSHA256(_qrHmacKey);
            var payloadBytes = Encoding.UTF8.GetBytes(payload);
            var sigBytes = hmac.ComputeHash(payloadBytes);
            var sig = Convert.ToBase64String(sigBytes);

            // Signed wrapper: {payload, sig}
            var signedData = new { payload, sig };
            return System.Text.Json.JsonSerializer.Serialize(signedData, jsonOptions);
        }

        /// <summary>
        /// QR veriyi parse eder ve HMAC imzasını doğrular.
        /// Geriye uyumluluk: Eski format (sig yok) geçiş döneminde kabul edilir.
        /// </summary>
        private QrCodeDataDto ParseAndVerifyQrData(string qrCodeData)
        {
            using var doc = JsonDocument.Parse(qrCodeData);
            var root = doc.RootElement;

            // Yeni format: {payload: "...", sig: "..."}
            if (root.TryGetProperty("payload", out var payloadEl) &&
                root.TryGetProperty("sig", out var sigEl))
            {
                var payload = payloadEl.GetString()
                    ?? throw new ArgumentException("QR payload null.");
                var sig = sigEl.GetString()
                    ?? throw new ArgumentException("QR sig null.");

                // HMAC doğrulama (constant-time karşılaştırma)
                using var hmac = new HMACSHA256(_qrHmacKey);
                var expectedSig = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
                var actualSig = Convert.FromBase64String(sig);

                if (!CryptographicOperations.FixedTimeEquals(expectedSig, actualSig))
                {
                    throw new System.Security.SecurityException("QR HMAC imza doğrulaması başarısız.");
                }

                // İmza geçerli — payload'ı parse et
                var qrData = JsonSerializer.Deserialize<QrCodeDataDto>(payload);
                return qrData ?? throw new ArgumentException("QR payload parse edilemedi.");
            }

            // Eski format (geriye uyumluluk — geçiş dönemi)
            _logger.LogWarning("İmzasız QR kod alındı — geçiş dönemi uyumluluk modu aktif.");
            var legacyData = JsonSerializer.Deserialize<QrCodeDataDto>(qrCodeData);
            return legacyData ?? throw new ArgumentException("QR veri parse edilemedi.");
        }

        public async Task<AttendanceRecordDto> SubmitAttendanceAsync(SubmitAttendanceDto submitDto, int studentId)
        {
            // QR kod verisini parse et — HMAC imza doğrulaması ile
            QrCodeDataDto? qrData;
            try
            {
                qrData = ParseAndVerifyQrData(submitDto.QrCodeData);
                if (qrData == null) throw new Exception("Invalid QR data");
            }
            catch (System.Security.SecurityException ex)
            {
                _logger.LogWarning("QR HMAC doğrulama başarısız: {Message}, StudentId: {StudentId}", ex.Message, studentId);
                throw new ArgumentException("QR kod bütünlük doğrulaması başarısız. Geçersiz veya değiştirilmiş QR kod.");
            }
            catch
            {
                throw new ArgumentException("Geçersiz QR kod verisi.");
            }

            // Oturum kontrolü - ŞİMDİ SessionId kullanıyoruz
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.Classroom)  // Session'ın kendi Classroom'ı
                .FirstOrDefaultAsync(s => s.Id == qrData.SessionId &&
                                         s.SessionCode == qrData.SessionCode &&
                                         s.IsActive);

            if (session == null)
            {
                throw new ArgumentException("Geçersiz veya süresi dolmuş QR kod.");
            }

            // ✅ FIX: Use DateTime.UtcNow
            if (DateTime.UtcNow > session.EndTime)
            {
                throw new InvalidOperationException("Yoklama süresi sona ermiştir.");
            }

            // Öğrenci ders kaydı kontrolü
            var studentCourse = await _context.StudentCourses
                .FirstOrDefaultAsync(sc => sc.StudentId == studentId &&
                                          sc.CourseId == session.CourseId &&
                                          sc.IsActive);

            if (studentCourse == null)
            {
                throw new ArgumentException("Bu derse kayıtlı değilsiniz.");
            }

            // Daha önce yoklama verilmiş mi kontrol et
            var existingRecord = await _context.AttendanceRecords
                .FirstOrDefaultAsync(ar => ar.SessionId == session.Id && ar.StudentId == studentId);

            if (existingRecord != null)
            {
                throw new InvalidOperationException("Bu oturum için zaten yoklama verdiniz.");
            }

            // Classroom kontrolü - Session'ın Classroom'ı yüklü mü?
            if (session.Classroom == null)
            {
                // Eğer navigation property yüklü değilse, explicit olarak yükle
                session.Classroom = await _context.Classrooms.FindAsync(session.ClassroomId);

                if (session.Classroom == null)
                {
                    throw new InvalidOperationException("Oturum sınıf bilgisi bulunamadı.");
                }
            }

            // Mesafe hesaplama - session.Classroom koordinatlarını kullan (✅ Task 9: Using LocationService)
            var distance = (decimal)_locationService.CalculateDistance(
                (double)submitDto.LocationLatitude,
                (double)submitDto.LocationLongitude,
                (double)session.Classroom.Latitude,
                (double)session.Classroom.Longitude
            );

            var isValidLocation = distance <= session.Classroom.Tolerance;

            // ✅ Task 7: Log attendance attempt (BEFORE throwing exception)
            var now = DateTime.UtcNow;
            var attemptLog = new AttendanceAttempt
            {
                SessionId = session.Id,
                StudentId = studentId,
                AttemptTime = now,
                LocationLatitude = submitDto.LocationLatitude,
                LocationLongitude = submitDto.LocationLongitude,
                DistanceFromClassroom = distance,
                IsLocationValid = isValidLocation,
                IsSuccessful = isValidLocation,
                FailureReason = isValidLocation ? null : $"Konum geçersiz: {distance:F0}m uzakta (tolerans: {session.Classroom.Tolerance}m)"
            };

            _context.AttendanceAttempts.Add(attemptLog);
            await _context.SaveChangesAsync(); // Save attempt log immediately

            if (!isValidLocation)
            {
                _logger.LogWarning(
                    "Failed attendance attempt: StudentId={StudentId}, SessionId={SessionId}, Distance={Distance}m, Tolerance={Tolerance}m",
                    studentId, session.Id, distance, session.Classroom.Tolerance);

                throw new InvalidOperationException(
                    $"Konumunuz sınıftan {distance:F0} metre uzakta. " +
                    $"Tolerans: {session.Classroom.Tolerance} metre.");
            }

            // Pending olarak kaydet — öğretmen sonuçlandırdığında final status hesaplanacak
            // Zamanlama bilgileri (Timestamp, StartTime farkı) finalizasyon sırasında kullanılır
            var attendanceRecord = new AttendanceRecord
            {
                SessionId = session.Id,
                StudentId = studentId,
                Timestamp = now,
                LocationLatitude = submitDto.LocationLatitude,
                LocationLongitude = submitDto.LocationLongitude,
                DistanceFromClassroom = (decimal?)distance,
                IsLocationValid = isValidLocation,
                IsPresent = false,  // Pending — öğretmen onayı bekleniyor
                Status = AttendanceStatus.Pending
            };

            _context.AttendanceRecords.Add(attendanceRecord);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException)
            {
                // Eş zamanlı insert — yoklama zaten kaydedildi
                var existing = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar => ar.SessionId == session.Id && ar.StudentId == studentId);
                if (existing != null)
                {
                    _logger.LogInformation("Concurrent QR scan detected for StudentId={StudentId}, SessionId={SessionId} — already recorded.", studentId, session.Id);
                    return new AttendanceRecordDto
                    {
                        Id = existing.Id, SessionId = session.Id, StudentId = studentId,
                        Timestamp = existing.Timestamp, DistanceFromClassroom = existing.DistanceFromClassroom,
                        IsLocationValid = existing.IsLocationValid, CourseName = session.Course.CourseName
                    };
                }
                throw;
            }
            catch (Microsoft.EntityFrameworkCore.DbUpdateException ex)
                when (ex.InnerException?.Message.Contains("UNIQUE") == true ||
                      ex.InnerException?.Message.Contains("duplicate key") == true)
            {
                // DB UNIQUE constraint ihlali — duplicate scan girişimi
                var existing = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar => ar.SessionId == session.Id && ar.StudentId == studentId);
                if (existing != null)
                {
                    _logger.LogInformation("Duplicate QR scan blocked for StudentId={StudentId}, SessionId={SessionId}.", studentId, session.Id);
                    return new AttendanceRecordDto
                    {
                        Id = existing.Id, SessionId = session.Id, StudentId = studentId,
                        Timestamp = existing.Timestamp, DistanceFromClassroom = existing.DistanceFromClassroom,
                        IsLocationValid = existing.IsLocationValid, CourseName = session.Course.CourseName
                    };
                }
                throw;
            }

            // SignalR: öğretmenin aktif oturum sayfasına canlı güncelleme gönder (fire-and-forget)
            _ = _hubContext.Clients
                .Group($"session-{session.Id}")
                .SendAsync("AttendanceRecorded", new
                {
                    studentId,
                    sessionId = session.Id,
                    status = attendanceRecord.Status.ToString(),
                    isLocationValid = attendanceRecord.IsLocationValid,
                    timestamp = attendanceRecord.Timestamp,
                });

            return new AttendanceRecordDto
            {
                Id = attendanceRecord.Id,
                SessionId = session.Id,
                StudentId = studentId,
                Timestamp = attendanceRecord.Timestamp,
                DistanceFromClassroom = distance,
                IsLocationValid = attendanceRecord.IsLocationValid,
                CourseName = session.Course.CourseName
            };
        }

        public async Task<List<AttendanceSessionDto>> GetTeacherActiveSessionsAsync(int teacherId)
        {
            // ✅ FIX: Use DateTime.UtcNow
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.Classroom)
                .Include(s => s.Teacher)
                .Where(s => s.TeacherId == teacherId && s.IsActive && s.EndTime > DateTime.UtcNow)
                .OrderByDescending(s => s.StartTime)
                .ToListAsync();

            return sessions.Select(s => new AttendanceSessionDto
            {
                Id = s.Id,
                CourseId = s.CourseId,
                CourseName = s.Course?.CourseName ?? "",
                CourseCode = s.Course?.CourseCode ?? "",
                SessionCode = s.SessionCode,
                QrCodeData = s.QrCodeData,
                StartTime = _timeService.ToLocalTime(s.StartTime),
                EndTime = _timeService.ToLocalTime(s.EndTime),
                ValidityDuration = s.CodeValidityDuration,
                IsActive = s.IsActive,
                AttendeeCount = 0,
                ClassroomName = s.Classroom?.Name ?? "",
                BuildingName = s.Classroom?.BuildingName ?? "",
                TeacherName = s.Teacher != null ? $"{s.Teacher.FirstName} {s.Teacher.LastName}" : "",
                CanStartAttendance = false
            }).ToList();
        }

        public async Task<List<StudentAttendanceDto>> GetStudentAttendanceHistoryAsync(int studentId, int courseId)
        {
            var records = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                    .ThenInclude(s => s.Course)
                .Include(ar => ar.Session)
                    .ThenInclude(s => s.Classroom)
                .Where(ar => ar.StudentId == studentId && ar.Session.CourseId == courseId)
                .OrderByDescending(ar => ar.Timestamp)
                .ToListAsync();

            return records.Select(ar => new StudentAttendanceDto
            {
                Id = ar.Id,
                SessionId = ar.SessionId,
                CourseName = ar.Session.Course.CourseName,
                CourseCode = ar.Session.Course.CourseCode,
                SessionDate = ar.Session.StartTime,
                SessionType = ar.Session.SessionType,
                ClassroomName = ar.Session.Classroom?.Name ?? "",
                BuildingName = ar.Session.Classroom?.BuildingName ?? "",
                IsPresent = ar.IsPresent,
                IsLocationValid = ar.IsLocationValid,
                DistanceFromClassroom = ar.DistanceFromClassroom,
                Timestamp = ar.Timestamp,
                IsExcused = ar.IsExcused,
                AttendanceStatus = ar.IsPresent ? (ar.IsLocationValid ? "Geçerli" : "Konum Geçersiz") : "Devamsız"
            }).ToList();
        }

        public async Task<List<AttendanceSessionDto>> GetTeacherCoursesWithStatusAsync(int teacherId)
        {
            var result = new List<AttendanceSessionDto>();
            // ✅ FIX: Use DateTime.UtcNow for timezone safety
            var now = DateTime.UtcNow;
            var today = now.Date;
            // DayOfWeek: 0=Pazar, 1=Pazartesi, 2=Salı, 3=Çarşamba, 4=Perşembe, 5=Cuma, 6=Cumartesi
            var currentDayOfWeek = (int)now.DayOfWeek;

            // Öğretmenin aktif derslerini getir
            var courses = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            // Bugünkü aktif oturumları al
            var todayActiveSessions = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Where(s => s.IsActive &&
                           s.StartTime.Date == today &&
                           s.EndTime > now)
                .ToListAsync();

            foreach (var course in courses)
            {
                if (course.Teacher == null)
                {
                    Console.Error.WriteLine($"Teacher is null for CourseId: {course.Id}. Skipping.");
                    continue;
                }

                // 1. SessionTemplate'lardan bugünkü oturumları bul
                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == currentDayOfWeek)
                    .OrderBy(st => st.StartTime)  // Saat sırasına göre sırala
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    if (template.Classroom == null)
                    {
                        Console.Error.WriteLine($"Classroom is null for TemplateId: {template.Id}. Skipping.");
                        continue;
                    }

                    var sessionStart = today.Add(template.StartTime);
                    var sessionEnd = today.Add(template.EndTime);

                    // Bu template için aktif oturum var mı?
                    var activeSession = todayActiveSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == template.ClassroomId &&
                        s.StartTime >= sessionStart.AddMinutes(-15) &&
                        s.StartTime <= sessionEnd);

                    var currentTime = TimeOnly.FromDateTime(now);
                    var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                    var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);
                    var earliestStart = templateStartTime.AddMinutes(-15);

                    // Yoklama başlatılabilir mi?
                    var canStart = currentTime >= earliestStart && currentTime <= templateEndTime;

                    if (activeSession != null)
                    {
                        // Zaten aktif oturum var
                        result.Add(new AttendanceSessionDto
                        {
                            Id = activeSession.Id,
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            ClassroomId = template.ClassroomId,
                            ClassroomName = template.Classroom.Name,
                            BuildingName = template.Classroom.BuildingName,
                            SessionCode = activeSession.SessionCode,
                            QrCodeData = activeSession.QrCodeData,
                            StartTime = _timeService.ToLocalTime(activeSession.StartTime),
                            EndTime = _timeService.ToLocalTime(activeSession.EndTime),
                            ValidityDuration = activeSession.CodeValidityDuration,
                            IsActive = true,
                            AttendeeCount = activeSession.AttendanceRecords.Count,
                            TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                            SessionType = template.SessionType,
                            CanStartAttendance = false
                        });
                    }
                    else if (canStart)
                    {
                        // Yoklama başlatılabilir
                        result.Add(new AttendanceSessionDto
                        {
                            Id = 0,
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            ClassroomId = template.ClassroomId,
                            ClassroomName = template.Classroom.Name,
                            BuildingName = template.Classroom.BuildingName,
                            SessionCode = "",
                            QrCodeData = null,
                            StartTime = sessionStart,
                            EndTime = sessionEnd,
                            ValidityDuration = 0,
                            IsActive = false,
                            AttendeeCount = 0,
                            TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                            SessionType = template.SessionType,
                            CanStartAttendance = true
                        });
                    }
                }

                // 2. SingleSession'lardan bugünkü oturumları bul
                var todaySingleSessions = course.SingleSessions
                    .Where(ss => ss.IsActive && ss.StartDateTime.Date == today)
                    .OrderBy(ss => ss.StartDateTime)  // Saat sırasına göre sırala
                    .ToList();

                foreach (var single in todaySingleSessions)
                {
                    if (single.Classroom == null)
                    {
                        Console.Error.WriteLine($"Classroom is null for SingleSessionId: {single.Id}. Skipping.");
                        continue;
                    }

                    var activeSession = todayActiveSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == single.ClassroomId &&
                        s.StartTime >= single.StartDateTime.AddMinutes(-15) &&
                        s.StartTime <= single.EndDateTime);

                    var currentTime = TimeOnly.FromDateTime(now);
                    var singleStartTime = TimeOnly.FromDateTime(single.StartDateTime);
                    var singleEndTime = TimeOnly.FromDateTime(single.EndDateTime);
                    var earliestStart = singleStartTime.AddMinutes(-15);
                    var canStart = currentTime >= earliestStart && currentTime <= singleEndTime;

                    if (activeSession != null)
                    {
                        result.Add(new AttendanceSessionDto
                        {
                            Id = activeSession.Id,
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            ClassroomId = single.ClassroomId,
                            ClassroomName = single.Classroom.Name,
                            BuildingName = single.Classroom.BuildingName,
                            SessionCode = activeSession.SessionCode,
                            QrCodeData = activeSession.QrCodeData,
                            StartTime = _timeService.ToLocalTime(activeSession.StartTime),
                            EndTime = _timeService.ToLocalTime(activeSession.EndTime),
                            ValidityDuration = activeSession.CodeValidityDuration,
                            IsActive = true,
                            AttendeeCount = activeSession.AttendanceRecords.Count,
                            TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                            SessionType = single.SessionType,
                            CanStartAttendance = false
                        });
                    }
                    else if (canStart)
                    {
                        result.Add(new AttendanceSessionDto
                        {
                            Id = 0,
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            ClassroomId = single.ClassroomId,
                            ClassroomName = single.Classroom.Name,
                            BuildingName = single.Classroom.BuildingName,
                            SessionCode = "",
                            QrCodeData = null,
                            StartTime = _timeService.ToLocalTime(single.StartDateTime),
                            EndTime = _timeService.ToLocalTime(single.EndDateTime),
                            ValidityDuration = 0,
                            IsActive = false,
                            AttendeeCount = 0,
                            TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                            SessionType = single.SessionType,
                            CanStartAttendance = true
                        });
                    }
                }
            }

            // Sonuçları saat sırasına göre sırala
            return result.OrderBy(s => s.StartTime).ToList();
        }

        public async Task<bool> EndAttendanceSessionAsync(int sessionId, int teacherId)
        {
            var session = await _context.AttendanceSessions
                .FirstOrDefaultAsync(s => s.Id == sessionId && s.TeacherId == teacherId);

            if (session == null)
            {
                return false;
            }

            // ✅ FIX: Use DateTime.UtcNow for timezone safety
            session.IsActive = false;
            session.EndTime = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<AttendanceRecordDto>> GetStudentUnexcusedAttendanceRecordsAsync(int studentId)
        {
            // ✅ FIX: Use DateTime.UtcNow for timezone safety
            var now = DateTime.UtcNow;
            var unexcusedRecords = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                    .ThenInclude(s => s.Course)
                .Where(ar => ar.StudentId == studentId && !ar.IsExcused && (!ar.IsPresent || !ar.IsLocationValid) && (ar.Session.EndTime < now || !ar.Session.IsActive))
                .Select(ar => new AttendanceRecordDto
                {
                    Id = ar.Id,
                    SessionId = ar.SessionId,
                    StudentId = ar.StudentId,
                    Timestamp = ar.Timestamp,
                    DistanceFromClassroom = ar.DistanceFromClassroom,
                    IsLocationValid = ar.IsLocationValid,
                    IsPresent = ar.IsPresent,
                    CourseName = ar.Session.Course.CourseName,
                    SessionDate = ar.Session.StartTime
                })
                .ToListAsync();

            return unexcusedRecords;
        }

        public string GenerateAttendanceCode()
        {
            return GenerateSessionCode();
        }

        /// <summary>
        /// ✅ Task 4: QR kodunu yeniler (session aktif ise)
        /// Güvenlik: Sadece session sahibi teacher yenileyebilir
        /// </summary>
        public async Task<AttendanceSessionDto> RefreshQRCodeAsync(int sessionId, int teacherId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(s => s.Classroom)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
            {
                throw new InvalidOperationException("Oturum bulunamadı.");
            }

            // Yetkilendirme: Sadece dersin öğretmeni yenileyebilir
            if (session.Course.TeacherId != teacherId)
            {
                throw new UnauthorizedAccessException("Bu oturumun QR kodunu yenileme yetkiniz yok.");
            }

            // Oturum aktif olmalı
            if (!session.IsActive)
            {
                throw new InvalidOperationException("Sona ermiş oturumun QR kodu yenilenemez.");
            }

            // Oturum süresi dolmuşsa yenileme yapılamaz
            var now = DateTime.UtcNow;
            if (now > session.EndTime)
            {
                throw new InvalidOperationException("Süresi dolmuş oturumun QR kodu yenilenemez.");
            }

            // Yeni session code oluştur (✅ Task 5: Collision check ile benzersiz)
            var oldSessionCode = session.SessionCode;
            var newSessionCode = await GenerateUniqueSessionCodeAsync();

            // QR data oluştur
            var newQrData = GenerateQRData(session.Id, session.CourseId, newSessionCode, session.EndTime);

            // Güncelle
            session.SessionCode = newSessionCode;
            session.QrCodeData = newQrData;

            await _context.SaveChangesAsync();

            // ✅ Audit log kaydet
            var auditLog = new AuditLog
            {
                UserId = teacherId,
                Action = AuditActions.QrCodeRefreshed,
                EntityType = "AttendanceSession",
                EntityId = sessionId,
                IsSuccess = true,
                Details = System.Text.Json.JsonSerializer.Serialize(new
                {
                    SessionId = sessionId,
                    CourseId = session.CourseId,
                    CourseName = session.Course.CourseName,
                    OldSessionCode = oldSessionCode, // Audit için saklıyoruz
                    NewSessionCode = newSessionCode,
                    RefreshedBy = teacherId,
                    RefreshedAt = now
                }),
                CreatedAt = now
            };

            _context.AuditLogs.Add(auditLog);
            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "QR kod yenilendi: SessionId={SessionId}, TeacherId={TeacherId}, OldCode={OldCode}, NewCode={NewCode}",
                sessionId, teacherId, oldSessionCode, newSessionCode);

            // DTO döndür
            return new AttendanceSessionDto
            {
                Id = session.Id,
                CourseId = session.CourseId,
                CourseName = session.Course.CourseName,
                CourseCode = session.Course.CourseCode,
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "",
                BuildingName = session.Classroom?.BuildingName ?? "",
                TeacherId = session.Course.TeacherId,
                TeacherName = $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}",
                SessionCode = newSessionCode,
                QrCodeData = newQrData,
                StartTime = _timeService.ToLocalTime(session.StartTime),
                EndTime = _timeService.ToLocalTime(session.EndTime),
                ValidityDuration = session.CodeValidityDuration,
                CodeValidityDuration = session.CodeValidityDuration,
                IsActive = true,
                AttendeeCount = await _context.AttendanceRecords.CountAsync(ar => ar.SessionId == sessionId),
                EnrolledStudentsCount = await _context.StudentCourses
                    .CountAsync(sc => sc.CourseId == session.CourseId && sc.IsActive),
                AttendedStudentsCount = await _context.AttendanceRecords
                    .CountAsync(ar => ar.SessionId == sessionId && ar.IsLocationValid),
                AttendanceRate = 0, // Hesaplanacak
                CanStartAttendance = false,
                SessionType = session.SessionType,
                CreatedDate = session.CreatedDate
            };
        }

        // ✅ Task 9: CalculateDistance removed - now using ILocationService

        /// <summary>
        /// Yaklaşan oturumları getirir (öğretmen için)
        /// Sadece 30 dakika içinde başlayacak veya şu an devam eden oturumları döndürür
        /// </summary>
        public async Task<List<UpcomingSessionDto>> GetUpcomingSessionsAsync(int teacherId)
        {
            // SessionTemplate saatleri yerel saat (Türkiye) olarak kaydedildiği için
            // karşılaştırmaları yerel saatle yapıyoruz
            var now = GetLocalNow();
            var today = now.Date;
            var currentDayOfWeek = (int)now.DayOfWeek;
            var currentTime = TimeOnly.FromDateTime(now);

            // AttendanceSession.EndTime UTC olarak kaydedildiği için ayrıca UTC tutuyoruz
            var utcNow = DateTime.UtcNow;

            // SingleSession.StartDateTime UTC olarak kaydedildiği için Türkiye gününün UTC aralığını önceden hesaplıyoruz
            var turkeyOffset = _timeService.GetUtcOffset();
            var todayStartInUtc = today.Add(-turkeyOffset); // Türkiye günü başlangıcının UTC karşılığı
            var todayEndInUtc = todayStartInUtc.AddDays(1);

            // Öğretmenin aktif derslerini ve oturum şablonlarını getir
            var courses = await _context.Courses
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive &&
                    ss.StartDateTime >= todayStartInUtc && ss.StartDateTime < todayEndInUtc))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            var todayActiveSessions = await _context.AttendanceSessions
                .Where(s => s.IsActive &&
                           s.StartTime >= todayStartInUtc &&
                           s.StartTime < todayEndInUtc &&
                           s.EndTime > utcNow &&
                           s.TeacherId == teacherId)
                .ToListAsync();

            // Bugün sonuçlandırılmış oturumları da al (tekrar başlatmayı engellemek için)
            var todayFinalizedSessions = await _context.AttendanceSessions
                .Where(s => s.IsFinalized &&
                           s.StartTime >= todayStartInUtc &&
                           s.StartTime < todayEndInUtc &&
                           s.TeacherId == teacherId)
                .ToListAsync();

            var result = new List<UpcomingSessionDto>();

            foreach (var course in courses)
            {
                // 1. SessionTemplate'lardan bugünkü oturumları bul
                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == currentDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    if (template.Classroom == null) continue;

                    var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                    var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);

                    // Template saatlerini UTC'ye çevir (eşleştirme için)
                    var templateStartUtc = today.Add(template.StartTime).Add(-turkeyOffset);
                    var templateEndUtc = today.Add(template.EndTime).Add(-turkeyOffset);

                    // 30 dakika önceden başlatılabilir
                    var earliestStart = templateStartTime.AddMinutes(-30);

                    // Şu ana kadar dakika
                    var sessionDateTime = today.Add(template.StartTime);
                    var minutesUntilStart = (sessionDateTime - now).TotalMinutes;

                    // Bu template için aktif oturum var mı? (zaman aralığı ile eşleştir)
                    var activeSession = todayActiveSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == template.ClassroomId &&
                        s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                        s.StartTime <= templateEndUtc);

                    // Bu template için sonuçlandırılmış oturum var mı? (zaman aralığı ile eşleştir)
                    var finalizedSession = todayFinalizedSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == template.ClassroomId &&
                        s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                        s.StartTime <= templateEndUtc);

                    // Yoklama başlatılabilir mi? (Sonuçlandırılmış ise başlatılamaz)
                    var canStart = currentTime >= earliestStart &&
                                   currentTime <= templateEndTime &&
                                   activeSession == null &&
                                   finalizedSession == null;

                    // Süresi dolmuş ve hiç işlem yapılmamış oturumları atla
                    if (currentTime > templateEndTime && activeSession == null && finalizedSession == null)
                        continue;

                    result.Add(new UpcomingSessionDto
                    {
                        SessionTemplateId = template.Id,
                        CourseId = course.Id,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        ClassroomName = template.Classroom.Name,
                        BuildingName = template.Classroom.BuildingName,
                        SessionType = template.SessionType,
                        StartTime = templateStartTime.ToString("HH:mm"),
                        EndTime = templateEndTime.ToString("HH:mm"),
                        DurationMinutes = (int)(template.EndTime - template.StartTime).TotalMinutes,
                        Tolerance = template.Classroom.Tolerance,
                        CanStart = canStart,
                        MinutesUntilStart = minutesUntilStart,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        IsFinalized = finalizedSession != null
                    });
                }

                // 2. SingleSession'lardan bugünkü oturumları bul
                foreach (var single in course.SingleSessions)
                {
                    if (single.Classroom == null) continue;

                    var singleStartLocal = _timeService.ToLocalTime(single.StartDateTime);
                    var singleEndLocal = _timeService.ToLocalTime(single.EndDateTime);
                    var singleStartTime = TimeOnly.FromDateTime(singleStartLocal);
                    var singleEndTime = TimeOnly.FromDateTime(singleEndLocal);
                    var earliestStart = singleStartTime.AddMinutes(-30);
                    var minutesUntilStart = (singleStartLocal - now).TotalMinutes;

                    // Single session saatleri artık UTC olarak kaydedildiği için doğrudan kullan
                    var singleStartUtc = single.StartDateTime;
                    var singleEndUtc = single.EndDateTime;

                    var activeSession = todayActiveSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == single.ClassroomId &&
                        s.StartTime >= singleStartUtc.AddMinutes(-30) &&
                        s.StartTime <= singleEndUtc);

                    var finalizedSession = todayFinalizedSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == single.ClassroomId &&
                        s.StartTime >= singleStartUtc.AddMinutes(-30) &&
                        s.StartTime <= singleEndUtc);

                    var canStart = currentTime >= earliestStart &&
                                   currentTime <= singleEndTime &&
                                   activeSession == null &&
                                   finalizedSession == null;

                    // Süresi dolmuş ve hiç işlem yapılmamış oturumları atla
                    if (currentTime > singleEndTime && activeSession == null && finalizedSession == null)
                        continue;

                    result.Add(new UpcomingSessionDto
                    {
                        SessionTemplateId = 0, // SingleSession için 0
                        CourseId = course.Id,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        ClassroomName = single.Classroom.Name,
                        BuildingName = single.Classroom.BuildingName,
                        SessionType = single.SessionType,
                        StartTime = singleStartTime.ToString("HH:mm"),
                        EndTime = singleEndTime.ToString("HH:mm"),
                        DurationMinutes = (int)(single.EndDateTime - single.StartDateTime).TotalMinutes,
                        Tolerance = single.Classroom.Tolerance,
                        CanStart = canStart,
                        MinutesUntilStart = minutesUntilStart,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        IsFinalized = finalizedSession != null
                    });
                }
            }

            return result.OrderBy(s => s.MinutesUntilStart).ToList();
        }

        /// <summary>
        /// SessionTemplate ID ile yoklama başlatır (sadeleştirilmiş)
        /// Ders ve sınıf bilgisi otomatik olarak template'den alınır
        /// </summary>
        public async Task<AttendanceSessionDto> StartAttendanceFromTemplateAsync(int sessionTemplateId, int teacherId, int durationMinutes)
        {
            // Template saatleri yerel saat olarak kaydedildiği için karşılaştırmalarda yerel saat kullanıyoruz
            var localNow = GetLocalNow();
            var today = localNow.Date;
            var currentTime = TimeOnly.FromDateTime(localNow);
            var currentDayOfWeek = (int)localNow.DayOfWeek;
            // AttendanceSession oluştururken UTC kullanıyoruz (veritabanı tutarlılığı)
            var now = DateTime.UtcNow;

            // Template'i getir
            var template = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .FirstOrDefaultAsync(st => st.Id == sessionTemplateId && st.IsActive);

            if (template == null)
            {
                throw new ArgumentException("Oturum şablonu bulunamadı.");
            }

            // Yetki kontrolü
            if (template.Course.TeacherId != teacherId)
            {
                throw new UnauthorizedAccessException("Bu oturum için yoklama başlatma yetkiniz yok.");
            }

            // Gün kontrolü
            if (template.DayOfWeek != currentDayOfWeek)
            {
                throw new InvalidOperationException("Bu oturum bugün için planlanmamış.");
            }

            // Zaman kontrolü - 30 dakika önceden başlatılabilir, ders bitiş saatine kadar + 15dk tolerans
            // DateTime kullanarak gece yarısı geçiş sorununu önlüyoruz (TimeOnly sarmallanır)
            var templateStartDateTime = today.Add(template.StartTime);
            var templateEndDateTime = today.Add(template.EndTime);
            // Gece yarısı geçişi: bitiş < başlangıç ise (ör: 23:30-00:30) ertesi güne taşı
            if (templateEndDateTime <= templateStartDateTime)
                templateEndDateTime = templateEndDateTime.AddDays(1);

            var earliestStartDateTime = templateStartDateTime.AddMinutes(-30);
            var latestStartDateTime = templateEndDateTime.AddMinutes(15);

            if (localNow < earliestStartDateTime)
            {
                var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                throw new InvalidOperationException(
                    $"Yoklama oturum saatinden en fazla 30 dakika önce başlatılabilir. " +
                    $"Oturum saati: {templateStartTime:HH\\:mm}. Şu anki saat: {TimeOnly.FromDateTime(localNow):HH\\:mm}");
            }

            if (localNow > latestStartDateTime)
            {
                var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);
                throw new InvalidOperationException(
                    $"Oturum süresi geçmiş. Bu oturum için yoklama başlatılamaz. " +
                    $"Oturum bitiş saati: {templateEndTime:HH\\:mm}. Şu anki saat: {TimeOnly.FromDateTime(localNow):HH\\:mm}");
            }

            // Aktif oturum kontrolü
            var existingSession = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.CourseId == template.CourseId &&
                                         s.ClassroomId == template.ClassroomId &&
                                         s.IsActive &&
                                         s.StartTime.Date == today &&
                                         s.EndTime > now);

            if (existingSession != null)
            {
                // Zaten aktif oturum var, bunu döndür
                return new AttendanceSessionDto
                {
                    Id = existingSession.Id,
                    CourseId = template.Course.Id,
                    CourseName = template.Course.CourseName,
                    CourseCode = template.Course.CourseCode,
                    ClassroomId = template.ClassroomId,
                    ClassroomName = template.Classroom?.Name ?? "",
                    BuildingName = template.Classroom?.BuildingName ?? "",
                    SessionCode = existingSession.SessionCode,
                    QrCodeData = existingSession.QrCodeData,
                    StartTime = _timeService.ToLocalTime(existingSession.StartTime),
                    EndTime = _timeService.ToLocalTime(existingSession.EndTime),
                    ValidityDuration = existingSession.CodeValidityDuration,
                    IsActive = true,
                    AttendeeCount = existingSession.AttendanceRecords.Count,
                    TeacherName = $"{template.Course.Teacher.FirstName} {template.Course.Teacher.LastName}",
                    SessionType = template.SessionType,
                    CanStartAttendance = false
                };
            }

            // Dönem kontrolü
            var currentSemester = await _context.Semesters
                .Where(s => s.IsCurrent && s.IsActive)
                .FirstOrDefaultAsync();

            if (currentSemester == null)
            {
                throw new InvalidOperationException(
                    "Aktif bir dönem bulunmuyor. Yoklama başlatmak için sistem yöneticisinin bir dönem tanımlaması gerekiyor.");
            }

            if (now < currentSemester.StartDate || now > currentSemester.EndDate)
            {
                throw new InvalidOperationException(
                    $"Dönem tarihleri dışındasınız. Aktif dönem: {currentSemester.Name} " +
                    $"({currentSemester.StartDate:dd.MM.yyyy} - {currentSemester.EndDate:dd.MM.yyyy})");
            }

            // Yeni oturum oluştur
            var sessionCode = await GenerateUniqueSessionCodeAsync();

            var attendanceSession = new AttendanceSession
            {
                CourseId = template.CourseId,
                Course = template.Course,
                ClassroomId = template.ClassroomId,
                Classroom = template.Classroom,
                TeacherId = teacherId,
                Teacher = template.Course.Teacher,
                SessionCode = sessionCode,
                QrCodeData = "", // Geçici
                StartTime = now,
                EndTime = now.AddMinutes(durationMinutes),
                CodeValidityDuration = durationMinutes,
                SessionType = template.SessionType,
                IsActive = true,
                SemesterId = currentSemester.Id
            };

            _context.AttendanceSessions.Add(attendanceSession);
            await _context.SaveChangesAsync();

            // QR data oluştur
            var qrData = GenerateQRData(attendanceSession.Id, template.CourseId, sessionCode, attendanceSession.EndTime);
            attendanceSession.QrCodeData = qrData;
            await _context.SaveChangesAsync();

            return new AttendanceSessionDto
            {
                Id = attendanceSession.Id,
                CourseId = template.Course.Id,
                CourseName = template.Course.CourseName,
                CourseCode = template.Course.CourseCode,
                ClassroomId = template.ClassroomId,
                ClassroomName = template.Classroom?.Name ?? "",
                BuildingName = template.Classroom?.BuildingName ?? "",
                SessionCode = sessionCode,
                QrCodeData = qrData,
                StartTime = _timeService.ToLocalTime(attendanceSession.StartTime),
                EndTime = _timeService.ToLocalTime(attendanceSession.EndTime),
                ValidityDuration = durationMinutes,
                IsActive = true,
                AttendeeCount = 0,
                TeacherName = $"{template.Course.Teacher.FirstName} {template.Course.Teacher.LastName}",
                SessionType = template.SessionType,
                CanStartAttendance = false
            };
        }

        /// <summary>
        /// Aktif oturumun canlı verilerini getirir (polling için)
        /// </summary>
        public async Task<LiveSessionDto> GetSessionLiveAsync(int sessionId, int teacherId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                    .ThenInclude(ar => ar.Student)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new ArgumentException("Oturum bulunamadı.");

            if (session.TeacherId != teacherId)
                throw new UnauthorizedAccessException("Bu oturuma erişim yetkiniz yok.");

            // Derse kayıtlı tüm öğrenciler
            var enrolledStudents = await _context.StudentCourses
                .Include(sc => sc.Student)
                .Where(sc => sc.CourseId == session.CourseId && sc.IsActive)
                .Select(sc => new { sc.Student!.Id, sc.Student.StudentNumber, sc.Student.FirstName, sc.Student.LastName })
                .ToListAsync();

            // QR okutan öğrenciler (henüz öğretmen onayı bekliyor olabilir)
            var attendedRecords = session.AttendanceRecords.ToList();

            var attendedStudentIds = new HashSet<int>(attendedRecords.Select(ar => ar.StudentId));

            var attendedStudents = attendedRecords.Select(ar => new AttendedStudentDto
            {
                StudentId = ar.StudentId,
                StudentNumber = ar.Student?.StudentNumber ?? "",
                FullName = $"{ar.Student?.FirstName} {ar.Student?.LastName}".Trim(),
                AttendanceTime = _timeService.ToLocalTime(ar.Timestamp),
                Status = ar.Status switch
                {
                    AttendanceStatus.PresentOnTime or AttendanceStatus.PresentLate
                        or AttendanceStatus.PresentTooLate or AttendanceStatus.PresentInvalidLocation => "Present",
                    AttendanceStatus.Excused => "Excused",
                    _ => "Absent"
                },
                DistanceFromClassroom = ar.DistanceFromClassroom,
                IsLocationValid = ar.IsLocationValid,
            }).ToList();

            var notAttendedStudents = enrolledStudents
                .Where(s => !attendedStudentIds.Contains(s.Id))
                .Select(s => new NotAttendedStudentDto
                {
                    StudentId = s.Id,
                    StudentNumber = s.StudentNumber ?? "",
                    FullName = $"{s.FirstName} {s.LastName}".Trim(),
                }).ToList();

            var totalStudents = enrolledStudents.Count;
            var presentCount = attendedStudents.Count;

            return new LiveSessionDto
            {
                Id = session.Id,
                CourseId = session.CourseId,
                CourseName = session.Course?.CourseName ?? "",
                CourseCode = session.Course?.CourseCode ?? "",
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "",
                SessionType = session.SessionType ?? "",
                StartTime = _timeService.ToLocalTime(session.StartTime),
                EndTime = _timeService.ToLocalTime(session.EndTime),
                IsActive = session.IsActive,
                QrCodeData = session.QrCodeData ?? "",
                SessionCode = session.SessionCode ?? "",
                QrCodeExpiry = DateTime.SpecifyKind(session.EndTime, DateTimeKind.Utc),
                ValidityDurationMinutes = session.CodeValidityDuration,
                TotalStudents = totalStudents,
                PresentCount = presentCount,
                AbsentCount = totalStudents - presentCount,
                AttendedStudents = attendedStudents,
                NotAttendedStudents = notAttendedStudents,
            };
        }

        /// <summary>
        /// QR kodunu yeniler ve sadece yeni QR verilerini döndürür (basitleştirilmiş)
        /// </summary>
        public async Task<RefreshQrResultDto> RefreshQrCodeSimpleAsync(int sessionId, int teacherId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Oturum bulunamadı." };
            }

            if (session.Course.TeacherId != teacherId)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Bu oturumu yenileme yetkiniz yok." };
            }

            if (!session.IsActive)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Oturum aktif değil." };
            }

            var now = DateTime.UtcNow;
            if (now > session.EndTime)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Oturum süresi dolmuş." };
            }

            // Yeni QR oluştur
            var newSessionCode = await GenerateUniqueSessionCodeAsync();
            var newQrData = GenerateQRData(session.Id, session.CourseId, newSessionCode, session.EndTime);

            session.SessionCode = newSessionCode;
            session.QrCodeData = newQrData;
            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "QR kod yenilendi (simple): SessionId={SessionId}, NewCode={NewCode}",
                sessionId, newSessionCode);

            return new RefreshQrResultDto
            {
                Success = true,
                NewQrCodeData = newQrData,
                NewSessionCode = newSessionCode,
                ExpiresAt = DateTime.SpecifyKind(session.EndTime, DateTimeKind.Utc)
            };
        }

        /// <summary>
        /// Öğretmen yoklamayı doğrular:
        /// - Onaylanan (verifiedStudentIds) öğrencilerin kaydı korunur
        /// - Onaylanmayan öğrencilerin IsPresent=false, Status=Absent yapılır
        /// - Hiç record'u olmayan öğrenciler için Absent kaydı oluşturulur
        /// - Oturum sonlandırılır ve IsFinalized=true yapılır
        /// </summary>
        public async Task<FinalizeAttendanceResultDto> FinalizeAttendanceAsync(int sessionId, int teacherId, FinalizeAttendanceDto dto)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Course)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new KeyNotFoundException("Oturum bulunamadı.");

            if (session.TeacherId != teacherId)
                throw new UnauthorizedAccessException("Bu oturumu sonlandırma yetkiniz yok.");

            if (session.IsFinalized)
                throw new InvalidOperationException("Bu oturum zaten sonuçlandırılmış.");

            // Derse kayıtlı aktif öğrencileri al
            var enrolledStudentIds = await _context.StudentCourses
                .Where(sc => sc.CourseId == session.CourseId && sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToListAsync();

            var verifiedSet = new HashSet<int>(dto.VerifiedStudentIds);
            int verifiedCount = 0;
            int rejectedCount = 0;
            int absentCount = 0;

            // Geç kalma toleransları
            const int LATE_TOLERANCE_MINUTES = 15;
            const int TOO_LATE_THRESHOLD_MINUTES = 30;

            // Mevcut attendance record'ları işle — Pending durumundan final statüye geçir
            foreach (var record in session.AttendanceRecords)
            {
                if (verifiedSet.Contains(record.StudentId))
                {
                    // Öğretmen onayladı → zamanlama bilgisinden final status hesapla
                    record.IsPresent = true;
                    var minutesLate = (record.Timestamp - session.StartTime).TotalMinutes;

                    if (!record.IsLocationValid)
                        record.Status = AttendanceStatus.PresentInvalidLocation;
                    else if (minutesLate <= 0)
                        record.Status = AttendanceStatus.PresentOnTime;
                    else if (minutesLate <= LATE_TOLERANCE_MINUTES)
                        record.Status = AttendanceStatus.PresentLate;
                    else if (minutesLate <= TOO_LATE_THRESHOLD_MINUTES)
                        record.Status = AttendanceStatus.PresentTooLate;
                    else
                        record.Status = AttendanceStatus.PresentTooLate;

                    verifiedCount++;
                }
                else
                {
                    // Öğretmen onaylamadı → yoklamayı geçersiz kıl
                    record.IsPresent = false;
                    record.Status = AttendanceStatus.Absent;
                    rejectedCount++;
                }
            }

            // Hiç record'u olmayan kayıtlı öğrenciler için Absent kaydı oluştur
            var existingStudentIds = session.AttendanceRecords.Select(r => r.StudentId).ToHashSet();
            var now = DateTime.UtcNow;

            foreach (var studentId in enrolledStudentIds)
            {
                if (!existingStudentIds.Contains(studentId))
                {
                    _context.AttendanceRecords.Add(new AttendanceRecord
                    {
                        SessionId = sessionId,
                        StudentId = studentId,
                        Timestamp = now,
                        IsPresent = false,
                        IsLocationValid = false,
                        Status = AttendanceStatus.Absent
                    });
                    absentCount++;
                }
            }

            // Oturumu sonlandır
            session.IsActive = false;
            session.EndTime = now;
            session.IsFinalized = true;

            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "Yoklama sonuçlandırıldı: SessionId={SessionId}, Verified={Verified}, Rejected={Rejected}, Absent={Absent}",
                sessionId, verifiedCount, rejectedCount, absentCount);

            return new FinalizeAttendanceResultDto
            {
                VerifiedCount = verifiedCount,
                RejectedCount = rejectedCount,
                AbsentCount = absentCount
            };
        }

        // ═══════════════════════════════════════════════════════════════════════════
        // ADMIN ATTENDANCE MANAGEMENT
        // ═══════════════════════════════════════════════════════════════════════════

        /// <inheritdoc />
        public async Task<AdminAttendanceUpdateResultDto> AdminBulkUpdateAttendanceAsync(
            AdminBulkUpdateAttendanceDto dto, int adminId)
        {
            var result = new AdminAttendanceUpdateResultDto();

            // 1. Oturumu ve ilişkili verileri yükle
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.AttendanceRecords)
                    .ThenInclude(ar => ar.Excuse)
                .FirstOrDefaultAsync(s => s.Id == dto.SessionId);

            if (session == null)
                throw new KeyNotFoundException("Oturum bulunamadı.");

            // 2. Admin departman yetkisi kontrolü
            var admin = await _context.Users.FindAsync(adminId);
            if (admin == null)
                throw new UnauthorizedAccessException("Admin bulunamadı.");

            if (session.Course?.DepartmentId != null && admin.DepartmentId != session.Course.DepartmentId)
                throw new UnauthorizedAccessException("Bu oturum sizin bölümünüze ait değil.");

            // 3. Dönem kontrolü — sadece aktif dönemde değişiklik yapılabilir
            if (session.SemesterId.HasValue)
            {
                var currentSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsCurrent);

                if (currentSemester == null || session.SemesterId.Value != currentSemester.Id)
                    throw new InvalidOperationException("Sadece aktif dönemdeki oturumların yoklaması değiştirilebilir.");
            }

            // 4. Record'ları ID bazlı map'e al
            var recordMap = session.AttendanceRecords.ToDictionary(r => r.Id);

            // 5. Her güncellemeyi işle
            try
            {
                foreach (var update in dto.Updates)
                {
                    if (!recordMap.TryGetValue(update.RecordId, out var record))
                    {
                        result.Errors.Add($"Kayıt {update.RecordId} bulunamadı.");
                        result.FailedCount++;
                        continue;
                    }

                    // Aynı durum ise atla
                    if (record.Status == update.NewStatus)
                        continue;

                    var oldStatus = record.Status;

                    // Durum geçiş mantığı
                    switch (update.NewStatus)
                    {
                        case AttendanceStatus.PresentOnTime:
                            record.IsPresent = true;
                            record.IsLocationValid = true;
                            record.IsExcused = false;
                            record.Status = AttendanceStatus.PresentOnTime;
                            break;

                        case AttendanceStatus.PresentLate:
                            record.IsPresent = true;
                            record.IsLocationValid = true;
                            record.IsExcused = false;
                            record.Status = AttendanceStatus.PresentLate;
                            break;

                        case AttendanceStatus.PresentTooLate:
                            record.IsPresent = true;
                            record.IsLocationValid = true;
                            record.IsExcused = false;
                            record.Status = AttendanceStatus.PresentTooLate;
                            break;

                        case AttendanceStatus.PresentInvalidLocation:
                            record.IsPresent = true;
                            record.IsLocationValid = false;
                            record.IsExcused = false;
                            record.Status = AttendanceStatus.PresentInvalidLocation;
                            break;

                        case AttendanceStatus.Absent:
                            record.IsPresent = false;
                            record.IsLocationValid = false;
                            record.IsExcused = false;
                            record.Status = AttendanceStatus.Absent;
                            break;

                        case AttendanceStatus.Excused:
                            record.IsPresent = true;
                            record.IsLocationValid = true;
                            record.IsExcused = true;
                            record.Status = AttendanceStatus.Excused;
                            // Pending mazeret başvurusu varsa otomatik onayla
                            if (record.Excuse != null && record.Excuse.Status == ExcuseStatus.Pending)
                            {
                                record.Excuse.Status = ExcuseStatus.Approved;
                                record.Excuse.ReviewedBy = adminId;
                                record.Excuse.ReviewedAt = DateTime.UtcNow;
                                record.Excuse.AdminResponse = "Yoklama yönetimi üzerinden otomatik onaylandı.";
                            }
                            break;

                        default:
                            result.Errors.Add($"Kayıt {update.RecordId}: Geçersiz durum değeri.");
                            result.FailedCount++;
                            continue;
                    }

                    // İlişkili Excuse cascade: Excused'dan çıkılıyorsa onaylı excuse'u iptal et
                    if (oldStatus == AttendanceStatus.Excused && update.NewStatus != AttendanceStatus.Excused)
                    {
                        if (record.Excuse != null && record.Excuse.Status == ExcuseStatus.Approved)
                        {
                            record.Excuse.Status = ExcuseStatus.Rejected;
                            record.Excuse.AdminResponse = $"Admin tarafından yoklama durumu değiştirildi: {update.Reason ?? "Belirtilmedi"}";
                            record.Excuse.ReviewedBy = adminId;
                            record.Excuse.ReviewedAt = DateTime.UtcNow;
                        }
                    }

                    _context.AttendanceRecords.Update(record);
                    result.UpdatedCount++;

                    _logger.LogInformation(
                        "Admin {AdminId} yoklama durumunu güncelledi: RecordId={RecordId}, {OldStatus} → {NewStatus}, Reason={Reason}",
                        adminId, record.Id, oldStatus, update.NewStatus, update.Reason ?? "-");
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Admin {AdminId} toplu yoklama güncelledi: SessionId={SessionId}, Updated={Updated}, Failed={Failed}",
                    adminId, dto.SessionId, result.UpdatedCount, result.FailedCount);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin {AdminId} toplu yoklama güncelleme hatası: SessionId={SessionId}", adminId, dto.SessionId);
                throw;
            }

            return result;
        }
    }
}