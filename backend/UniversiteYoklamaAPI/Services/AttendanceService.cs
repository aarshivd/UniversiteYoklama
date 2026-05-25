using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Hubs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Telemetry;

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
        private readonly IDeviceService _deviceService;
        private readonly byte[] _qrHmacKey;
        private readonly AttendanceAttemptBatchProcessor? _attemptBatchProcessor;
        private readonly AppMetrics? _metrics;

        public AttendanceService(
            ApplicationDbContext context,
            ILogger<AttendanceService> logger,
            ILocationService locationService,
            IScheduleConflictService conflictService,
            ISystemTimeService timeService,
            IHubContext<AttendanceHub> hubContext,
            INotificationService notificationService,
            IDeviceService deviceService,
            IConfiguration configuration,
            AttendanceAttemptBatchProcessor? attemptBatchProcessor = null,
            AppMetrics? metrics = null)
        {
            _context = context;
            _logger = logger;
            _locationService = locationService;
            _conflictService = conflictService;
            _timeService = timeService;
            _hubContext = hubContext;
            _notificationService = notificationService;
            _deviceService = deviceService;
            _attemptBatchProcessor = attemptBatchProcessor;
            _metrics = metrics;

            var hmacSecret = Environment.GetEnvironmentVariable("QR_HMAC_SECRET");
            if (string.IsNullOrEmpty(hmacSecret))
            {
                var env = configuration["ASPNETCORE_ENVIRONMENT"] ?? "Production";
                if (env == "Development")
                {
                    hmacSecret = configuration["AttendanceSettings:QrHmacSecret"];
                    if (!string.IsNullOrEmpty(hmacSecret))
                        logger.LogWarning("QR HMAC secret appsettings.json'dan okunuyor (yalnÄ±zca geliÅŸtirme ortamÄ±).");
                }
            }
            if (string.IsNullOrEmpty(hmacSecret))
                throw new InvalidOperationException("QR HMAC secret yapÄ±landÄ±rÄ±lmadÄ±. QR_HMAC_SECRET ortam deÄŸiÅŸkenini veya appsettings.json'u (yalnÄ±zca geliÅŸtirme) ayarlayÄ±n.");

            try
            {
                _qrHmacKey = Convert.FromBase64String(hmacSecret);
            }
            catch (FormatException)
            {
                _qrHmacKey = Encoding.UTF8.GetBytes(hmacSecret);
                logger.LogWarning("QR_HMAC_SECRET base64 olarak Ã§Ã¶zÃ¼mlenemedi, UTF-8 fallback kullanÄ±ldÄ±. Production'da `openssl rand -base64 32` ile base64 secret Ã¼retin.");
            }

            if (_qrHmacKey.Length < 32)
                throw new InvalidOperationException(
                    $"QR HMAC key entropy Ã§ok dÃ¼ÅŸÃ¼k: {_qrHmacKey.Length} byte. Minimum 32 byte (256-bit) gerekli. " +
                    "`openssl rand -base64 32` ile Ã¼retin.");
        }

        private DateTime GetLocalNow() => _timeService.GetNow();

        internal static (string? Ip, string? Ua, string? DeviceHash) ExtractClientContext(HttpContext? ctx)
        {
            if (ctx == null) return (null, null, null);
            var ip = ctx.Connection.RemoteIpAddress?.ToString();
            if (!string.IsNullOrEmpty(ip) && ip.StartsWith("::ffff:", StringComparison.Ordinal))
                ip = ip[7..];
            var ua = ctx.Request.Headers.UserAgent.ToString();
            if (ua.Length > 500) ua = ua[..500];
            var deviceHash = ctx.Items.TryGetValue("DeviceHash", out var dh) ? dh?.ToString() : null;
            if (string.IsNullOrEmpty(deviceHash))
                deviceHash = ctx.Items.TryGetValue("DPoP:Jkt", out var jkt) ? jkt?.ToString() : null;
            if (deviceHash != null && deviceHash.Length > 256) deviceHash = deviceHash[..256];
            return (string.IsNullOrEmpty(ip) ? null : ip,
                    string.IsNullOrEmpty(ua) ? null : ua,
                    string.IsNullOrEmpty(deviceHash) ? null : deviceHash);
        }

        public async Task<AttendanceSessionDto> StartAttendanceSessionAsync(
    int courseId, int teacherId, int classroomId, int validityDurationMinutes)
        {
            var course = await _context.Courses
                .AsSplitQuery()
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                    .ThenInclude(ss => ss.Classroom)
                .FirstOrDefaultAsync(c => c.Id == courseId && c.TeacherId == teacherId && c.IsActive);

            if (course == null)
            {
                throw new ArgumentException("Ders bulunamadÄ± veya yetkiniz yok.");
            }

            var classroom = await _context.Classrooms.FindAsync(classroomId);
            if (classroom == null)
            {
                throw new ArgumentException("SÄ±nÄ±f bulunamadÄ±.");
            }

            var localNow = GetLocalNow();
            var today = localNow.Date;
            var currentDayOfWeek = (int)localNow.DayOfWeek;
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;


            var existingSession = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.CourseId == courseId &&
                                         s.IsActive &&
                                         s.StartTime.Date == today &&
                                         s.EndTime > now);

            if (existingSession != null)
            {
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
                    StartTime = DateTime.SpecifyKind(existingSession.StartTime, DateTimeKind.Utc),
                    EndTime = DateTime.SpecifyKind(existingSession.EndTime, DateTimeKind.Utc),
                    ValidityDuration = existingSession.CodeValidityDuration,
                    IsActive = true,
                    AttendeeCount = existingSession.AttendanceRecords.Count,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    SessionType = existingSession.SessionType,
                    CanStartAttendance = false
                };
            }

            var currentTime = TimeOnly.FromDateTime(localNow);

            _logger.LogDebug("[StartSession] Searching for session - DayOfWeek: {DayOfWeek}, ClassroomId: {ClassroomId}, CurrentTime(Local): {CurrentTime:HH:mm}",
                currentDayOfWeek, classroomId, currentTime);
            _logger.LogDebug("[StartSession] Available Templates Count: {Count}", course.SessionTemplates.Count);

            foreach (var template in course.SessionTemplates)
            {
                _logger.LogDebug("[StartSession] Template - Id: {Id}, DayOfWeek: {DayOfWeek}, ClassroomId: {ClassroomId}, StartTime: {StartTime}, EndTime: {EndTime}, IsActive: {IsActive}",
                    template.Id, template.DayOfWeek, template.ClassroomId, template.StartTime, template.EndTime, template.IsActive);
            }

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
                .ToList();

            var matchingTemplate = candidateTemplates
                .Where(x =>
                {
                    if (x.EarliestStart > x.EndTime)
                    {
                        return (currentTime >= x.EarliestStart || currentTime <= x.EndTime);
                    }
                    else
                    {
                        return (currentTime >= x.EarliestStart && currentTime <= x.EndTime);
                    }
                })
                .OrderBy(x => x.StartTime)
                .FirstOrDefault()?.Template;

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
                var templateStartTime = TimeOnly.FromTimeSpan(matchingTemplate.StartTime);
                var templateEndTime = TimeOnly.FromTimeSpan(matchingTemplate.EndTime);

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
                        $"Bu oturum iÃ§in yoklama henÃ¼z baÅŸlatÄ±lamaz. " +
                        $"Oturum saati: {templateStartTime:HH\\:mm} - {templateEndTime:HH\\:mm}. " +
                        $"Yoklama oturumu baÅŸlamadan 30 dakika Ã¶nce baÅŸlatÄ±labilir. " +
                        $"Åu anki saat: {currentTime:HH\\:mm}");
                }
            }
            else if (matchingSingle != null)
            {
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
                        $"Bu oturum iÃ§in yoklama henÃ¼z baÅŸlatÄ±lamaz. " +
                        $"Oturum saati: {singleStartTime:HH\\:mm} - {singleEndTime:HH\\:mm}. " +
                        $"Yoklama oturumu baÅŸlamadan 30 dakika Ã¶nce baÅŸlatÄ±labilir. " +
                        $"Åu anki saat: {currentTime:HH\\:mm}");
                }
            }
            else
            {
                throw new InvalidOperationException(
                    $"BugÃ¼n bu ders iÃ§in seÃ§ilen sÄ±nÄ±fta ({classroom.Name}) kayÄ±tlÄ± bir oturum bulunamadÄ±. " +
                    "LÃ¼tfen doÄŸru sÄ±nÄ±fÄ± seÃ§tiÄŸinizden ve oturumun bugÃ¼n olduÄŸundan emin olun.");
            }

            var courseSemester = await _context.Semesters.FindAsync(course.SemesterId);
            if (courseSemester == null || !courseSemester.IsActive)
            {
                throw new InvalidOperationException(
                    "Bu dersin ait olduÄŸu dÃ¶nem aktif deÄŸil veya bulunamadÄ±.");
            }

            if (localNow < courseSemester.StartDate || localNow > courseSemester.EndDate)
            {
                throw new InvalidOperationException(
                    $"DÃ¶nem tarihleri dÄ±ÅŸÄ±ndasÄ±nÄ±z. Dersin dÃ¶nemi: {courseSemester.Name} " +
                    $"({courseSemester.StartDate:dd.MM.yyyy} - {courseSemester.EndDate:dd.MM.yyyy})");
            }

            if (courseSemester.IsDateInExamPeriod(localNow))
            {
                throw new InvalidOperationException(
                    "SÄ±nav tarihlerinde (vize, final, bÃ¼tÃ¼nleme vb.) normal ders oturumu baÅŸlatÄ±lamaz.");
            }

            var conflictCheck = await _conflictService.CheckAttendanceSessionConflictAsync(
                teacherId, classroomId, sessionStart, sessionEnd, courseId);
            if (conflictCheck.HasConflict)
            {
                throw new InvalidOperationException(conflictCheck.Message);
            }

            var sessionCode = await GenerateUniqueSessionCodeAsync();

            var attendanceSession = new AttendanceSession
            {
                CourseId = courseId,
                Course = course,
                ClassroomId = classroomId,
                Classroom = classroom,
                TeacherId = teacherId,
                Teacher = course.Teacher,
                SessionCode = sessionCode,
                QrCodeData = "",
                StartTime = now,
                EndTime = now.AddMinutes(validityDurationMinutes),
                CodeValidityDuration = validityDurationMinutes,
                SessionType = sessionType,
                IsActive = true,
                SemesterId = course.SemesterId
            };

            _context.AttendanceSessions.Add(attendanceSession);
            await _context.SaveChangesAsync();

            var qrData = GenerateQRData(attendanceSession.Id, courseId, sessionCode, attendanceSession.EndTime);
            attendanceSession.QrCodeData = qrData;

            await _context.SaveChangesAsync();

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

        public async Task<AttendanceSessionDto> StartExamAttendanceSessionAsync(
            int examSessionId, int teacherId, int validityDurationMinutes)
        {
            var examSession = await _context.ExamSessions
                .Include(e => e.Course)
                    .ThenInclude(c => c!.Teacher)
                .Include(e => e.Classroom)
                .FirstOrDefaultAsync(e => e.Id == examSessionId && e.IsActive);

            if (examSession == null)
            {
                throw new ArgumentException("Sınav bulunamadı.");
            }

            var course = examSession.Course;
            var classroom = examSession.Classroom;
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            var localNow = GetLocalNow();

            var existingSession = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.ExamSessionId == examSessionId &&
                                         s.IsActive &&
                                         s.EndTime > now);

            if (existingSession != null)
            {
                return new AttendanceSessionDto
                {
                    Id = existingSession.Id,
                    CourseId = course!.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    ClassroomName = classroom?.Name ?? "",
                    BuildingName = classroom?.BuildingName ?? "",
                    SessionCode = existingSession.SessionCode,
                    QrCodeData = existingSession.QrCodeData,
                    StartTime = DateTime.SpecifyKind(existingSession.StartTime, DateTimeKind.Utc),
                    EndTime = DateTime.SpecifyKind(existingSession.EndTime, DateTimeKind.Utc),
                    ValidityDuration = existingSession.CodeValidityDuration,
                    IsActive = true,
                    AttendeeCount = existingSession.AttendanceRecords.Count,
                    TeacherName = $"{course.Teacher?.FirstName} {course.Teacher?.LastName}",
                    SessionType = existingSession.SessionType,
                    CanStartAttendance = false
                };
            }

            var examStartTime = examSession.StartDateTime;
            var examEndTime = examSession.EndDateTime;
            var earliestStart = examStartTime.AddMinutes(-30);

            if (localNow < earliestStart || localNow > examEndTime)
            {
                throw new InvalidOperationException(
                    $"Bu oturum için yoklama henüz başlatılamaz. Sınav saati: {examStartTime:HH\\:mm} - {examEndTime:HH\\:mm}. " +
                    $"Yoklama sınav başlamadan 30 dakika önce başlatılabilir.");
            }

            var conflictCheck = await _conflictService.CheckAttendanceSessionConflictAsync(
                teacherId, examSession.ClassroomId, examStartTime, examEndTime, examSession.CourseId);
            if (conflictCheck.HasConflict)
            {
                throw new InvalidOperationException(conflictCheck.Message);
            }

            var sessionCode = await GenerateUniqueSessionCodeAsync();

            var attendanceSession = new AttendanceSession
            {
                CourseId = examSession.CourseId,
                Course = course,
                ClassroomId = examSession.ClassroomId,
                Classroom = classroom,
                TeacherId = teacherId,
                Teacher = course!.Teacher,
                SessionCode = sessionCode,
                QrCodeData = "",
                StartTime = now,
                EndTime = now.AddMinutes(validityDurationMinutes),
                CodeValidityDuration = validityDurationMinutes,
                SessionType = "Exam",
                ExamType = examSession.ExamType,
                ExamSessionId = examSession.Id,
                IsActive = true,
                SemesterId = examSession.SemesterId
            };

            _context.AttendanceSessions.Add(attendanceSession);
            await _context.SaveChangesAsync();

            var qrData = GenerateQRData(attendanceSession.Id, course.Id, sessionCode, attendanceSession.EndTime);
            attendanceSession.QrCodeData = qrData;

            await _context.SaveChangesAsync();

            _ = NotifyEnrolledStudentsSessionStartedAsync(course.Id, course.CourseName, course.CourseCode);

            return new AttendanceSessionDto
            {
                Id = attendanceSession.Id,
                CourseId = course.Id,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                ClassroomName = classroom?.Name ?? "",
                BuildingName = classroom?.BuildingName ?? "",
                SessionCode = sessionCode,
                QrCodeData = qrData,
                StartTime = _timeService.ToLocalTime(attendanceSession.StartTime),
                EndTime = _timeService.ToLocalTime(attendanceSession.EndTime),
                ValidityDuration = validityDurationMinutes,
                IsActive = true,
                AttendeeCount = 0,
                TeacherName = $"{course.Teacher?.FirstName} {course.Teacher?.LastName}",
                SessionType = "Exam",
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
                        "Yoklama BaÅŸlatÄ±ldÄ±",
                        $"{courseCode} - {courseName} dersi iÃ§in yoklama baÅŸlatÄ±ldÄ±.",
                        "/attendance"));

                await Task.WhenAll(tasks);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to notify students for session start, courseId={CourseId}", courseId);
            }
        }

        private async Task NotifyEnrolledStudentsBlockSessionStartedAsync(
            int courseId, string courseName, string courseCode, byte blockSize, DateTime firstStartUtc, DateTime lastEndUtc)
        {
            try
            {
                var firstLocal = _timeService.ToLocalTime(firstStartUtc);
                var lastLocal = _timeService.ToLocalTime(lastEndUtc);
                var hours = (int)Math.Round((lastEndUtc - firstStartUtc).TotalHours);

                var studentIds = await _context.StudentCourses
                    .Where(sc => sc.CourseId == courseId && sc.IsActive)
                    .Select(sc => sc.StudentId)
                    .ToListAsync();

                var tasks = studentIds.Select(studentId =>
                    _notificationService.CreateAsync(
                        studentId,
                        "BlockSessionStarted",
                        "Blok Yoklama BaÅŸlatÄ±ldÄ±",
                        $"{courseCode} - {courseName} dersi iÃ§in {blockSize} oturumluk blok yoklama baÅŸlatÄ±ldÄ± ({firstLocal:HH\\:mm}-{lastLocal:HH\\:mm}, ~{hours} saat).",
                        "/attendance"));

                await Task.WhenAll(tasks);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to notify students for block session start, courseId={CourseId}", courseId);
            }
        }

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

        private async Task<string> GenerateUniqueSessionCodeAsync()
        {
            const int maxAttempts = 10;

            for (int attempt = 0; attempt < maxAttempts; attempt++)
            {
                var code = GenerateSessionCode();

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

            throw new InvalidOperationException(
                "Benzersiz oturum kodu oluÅŸturulamadÄ±. LÃ¼tfen tekrar deneyin.");
        }

        private string GenerateQRData(int sessionId, int courseId, string sessionCode, DateTime endTime)
        {
            var data = new
            {
                SessionId = sessionId,
                SessionCode = sessionCode
            };

            var jsonOptions = new System.Text.Json.JsonSerializerOptions
            {
                PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase
            };

            var payload = System.Text.Json.JsonSerializer.Serialize(data, jsonOptions);

            using var hmac = new HMACSHA256(_qrHmacKey);
            var payloadBytes = Encoding.UTF8.GetBytes(payload);
            var sigBytes = hmac.ComputeHash(payloadBytes);
            var sig = Convert.ToBase64String(sigBytes);

            var signedData = new { payload, sig };
            return System.Text.Json.JsonSerializer.Serialize(signedData, jsonOptions);
        }

        private QrCodeDataDto ParseAndVerifyQrData(string qrCodeData)
        {
            using var doc = JsonDocument.Parse(qrCodeData);
            var root = doc.RootElement;

            if (root.TryGetProperty("payload", out var payloadEl) &&
                root.TryGetProperty("sig", out var sigEl))
            {
                var payload = payloadEl.GetString()
                    ?? throw new ArgumentException("QR payload null.");
                var sig = sigEl.GetString()
                    ?? throw new ArgumentException("QR sig null.");

                using var hmac = new HMACSHA256(_qrHmacKey);
                var expectedSig = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
                var actualSig = Convert.FromBase64String(sig);

                if (!CryptographicOperations.FixedTimeEquals(expectedSig, actualSig))
                {
                    throw new System.Security.SecurityException("QR HMAC imza doÄŸrulamasÄ± baÅŸarÄ±sÄ±z.");
                }

                var qrData = JsonSerializer.Deserialize<QrCodeDataDto>(payload);
                return qrData ?? throw new ArgumentException("QR payload parse edilemedi.");
            }

            _logger.LogWarning("Ä°mzasÄ±z QR kod alÄ±ndÄ± â€” geÃ§iÅŸ dÃ¶nemi uyumluluk modu aktif.");
            var legacyData = JsonSerializer.Deserialize<QrCodeDataDto>(qrCodeData);
            return legacyData ?? throw new ArgumentException("QR veri parse edilemedi.");
        }

        public async Task<AttendanceRecordDto> SubmitAttendanceAsync(SubmitAttendanceDto submitDto, int studentId, HttpContext? httpContext = null)
        {
            var sw = _metrics != null ? Stopwatch.StartNew() : null;
            try
            {
            return await SubmitAttendanceInternalAsync(submitDto, studentId, httpContext);
            }
            finally
            {
                if (sw != null)
                {
                    sw.Stop();
                    _metrics!.AttendanceSubmitDuration.Record(sw.Elapsed.TotalMilliseconds);
                    _metrics.AttendanceSubmitTotal.Add(1);
                }
            }
        }

        private async Task<AttendanceRecordDto> SubmitAttendanceInternalAsync(SubmitAttendanceDto submitDto, int studentId, HttpContext? httpContext = null)
        {
            QrCodeDataDto? qrData;
            try
            {
                qrData = ParseAndVerifyQrData(submitDto.QrCodeData);
                if (qrData == null) throw new Exception("Invalid QR data");
            }
            catch (System.Security.SecurityException ex)
            {
                _logger.LogWarning("QR HMAC doÄŸrulama baÅŸarÄ±sÄ±z: {Message}, StudentId: {StudentId}", ex.Message, studentId);
                throw new ArgumentException("QR kod bÃ¼tÃ¼nlÃ¼k doÄŸrulamasÄ± baÅŸarÄ±sÄ±z. GeÃ§ersiz veya deÄŸiÅŸtirilmiÅŸ QR kod.");
            }
            catch
            {
                throw new ArgumentException("GeÃ§ersiz QR kod verisi.");
            }

            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.Classroom)
                .FirstOrDefaultAsync(s => s.Id == qrData.SessionId &&
                                         s.SessionCode == qrData.SessionCode &&
                                         s.IsActive);

            if (session == null)
            {
                throw new ArgumentException("GeÃ§ersiz veya sÃ¼resi dolmuÅŸ QR kod.");
            }

            if (UniversiteYoklamaAPI.Helpers.TimeHelper.Now > session.EndTime)
            {
                throw new InvalidOperationException("Yoklama sÃ¼resi sona ermiÅŸtir.");
            }

            {
                var sessionLocal = _timeService.ToLocalTime(session.StartTime);
                var sessionDate = sessionLocal.Date;
                var sessionDayOfWeek = (int)sessionLocal.DayOfWeek;
                var sessionTimeOfDay = sessionLocal.TimeOfDay;

                var hasCancelledOverride = await _context.SessionTemplateOverrides
                    .AsNoTracking()
                    .AnyAsync(o => o.IsActive
                                   && o.IsCancelled
                                   && o.OverrideDate.Date == sessionDate
                                   && o.SessionTemplate.CourseId == session.CourseId
                                   && o.SessionTemplate.DayOfWeek == sessionDayOfWeek
                                   && o.SessionTemplate.StartTime == sessionTimeOfDay);
                if (hasCancelledOverride)
                {
                    throw new InvalidOperationException("Bu oturum bu hafta iÃ§in iptal edildi.");
                }
            }

            var studentCourse = await _context.StudentCourses
                .FirstOrDefaultAsync(sc => sc.StudentId == studentId &&
                                          sc.CourseId == session.CourseId &&
                                          sc.IsActive);

            if (studentCourse == null)
            {
                throw new ArgumentException("Bu derse kayÄ±tlÄ± deÄŸilsiniz.");
            }

            var existingRecord = await _context.AttendanceRecords
                .FirstOrDefaultAsync(ar => ar.SessionId == session.Id && ar.StudentId == studentId);

            if (existingRecord != null)
            {
                throw new InvalidOperationException("Bu oturum iÃ§in zaten yoklama verdiniz.");
            }

            if (session.Classroom == null)
            {
                session.Classroom = await _context.Classrooms.FindAsync(session.ClassroomId);

                if (session.Classroom == null)
                {
                    throw new InvalidOperationException("Oturum sÄ±nÄ±f bilgisi bulunamadÄ±.");
                }
            }

            var distance = (decimal)_locationService.CalculateDistance(
                (double)submitDto.LocationLatitude,
                (double)submitDto.LocationLongitude,
                (double)session.Classroom.Latitude,
                (double)session.Classroom.Longitude
            );

            var isValidLocation = distance <= session.Classroom.Tolerance;

            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            var (clientIp, clientUa, clientDeviceHash) = ExtractClientContext(httpContext);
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
                FailureReason = isValidLocation ? null : $"Konum geÃ§ersiz: {distance:F0}m uzakta (tolerans: {session.Classroom.Tolerance}m)",
                IpAddress = clientIp,
                UserAgent = clientUa,
                DeviceHash = clientDeviceHash
            };

            if (_attemptBatchProcessor == null || !_attemptBatchProcessor.TryEnqueue(attemptLog))
            {
                _context.AttendanceAttempts.Add(attemptLog);
                await _context.SaveChangesAsync();
            }

            if (!isValidLocation)
            {
                _logger.LogWarning(
                    "Failed attendance attempt: StudentId={StudentId}, SessionId={SessionId}, Distance={Distance}m, Tolerance={Tolerance}m",
                    studentId, session.Id, distance, session.Classroom.Tolerance);

                throw new InvalidOperationException(
                    $"Konumunuz sÄ±nÄ±ftan {distance:F0} metre uzakta. " +
                    $"Tolerans: {session.Classroom.Tolerance} metre.");
            }

            var locationMocked = submitDto.LocationMocked == true;
            if (locationMocked)
            {
                await _deviceService.LogAuditAsync(
                    AuditActions.MockLocationDetected,
                    studentId,
                    $"Session {session.Id}, accuracy={submitDto.LocationAccuracy:F1}m, distance={distance:F0}m",
                    null, null, "/api/attendance/submit", false,
                    "Mock GPS tespit edildi â€” Ã¶ÄŸretmen onayÄ±na alÄ±ndÄ±");
                _logger.LogWarning(
                    "Mock GPS detected for student {StudentId} session {SessionId}",
                    studentId, session.Id);
            }

            var attendanceRecord = new AttendanceRecord
            {
                SessionId = session.Id,
                StudentId = studentId,
                Timestamp = now,
                LocationLatitude = submitDto.LocationLatitude,
                LocationLongitude = submitDto.LocationLongitude,
                LocationAccuracy = submitDto.LocationAccuracy,
                IsLocationMocked = locationMocked,
                DistanceFromClassroom = (decimal?)distance,
                IsLocationValid = isValidLocation,
                IsPresent = false,
                Status = AttendanceStatus.Pending,
                IpAddress = clientIp,
                UserAgent = clientUa,
                DeviceHash = clientDeviceHash,
            };

            _context.AttendanceRecords.Add(attendanceRecord);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException)
            {
                var existing = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar => ar.SessionId == session.Id && ar.StudentId == studentId);
                if (existing != null)
                {
                    _logger.LogInformation("Concurrent QR scan detected for StudentId={StudentId}, SessionId={SessionId} â€” already recorded.", studentId, session.Id);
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

            var studentProfilePhotoUpdatedAt = await _context.Users
                .AsNoTracking()
                .Where(u => u.Id == studentId)
                .Select(u => u.ProfilePhotoUpdatedAt)
                .FirstOrDefaultAsync();

            _ = _hubContext.Clients
                .Group($"session-{session.Id}")
                .SendAsync("AttendanceRecorded", new
                {
                    studentId,
                    sessionId = session.Id,
                    status = attendanceRecord.Status.ToString(),
                    isLocationValid = attendanceRecord.IsLocationValid,
                    timestamp = attendanceRecord.Timestamp,
                    profilePhotoUpdatedAt = studentProfilePhotoUpdatedAt,
                });

            List<BlockTimeRangeDto>? blockTimeRanges = null;
            if (session.BlockGroupId.HasValue)
            {
                var memberSessions = await _context.AttendanceSessions
                    .AsNoTracking()
                    .Where(s => s.BlockGroupId == session.BlockGroupId)
                    .OrderBy(s => s.StartTime)
                    .Select(s => new BlockTimeRangeDto
                    {
                        StartTime = DateTime.SpecifyKind(s.StartTime, DateTimeKind.Utc),
                        EndTime = DateTime.SpecifyKind(s.EndTime, DateTimeKind.Utc)
                    })
                    .ToListAsync();
                blockTimeRanges = memberSessions;
            }

            return new AttendanceRecordDto
            {
                Id = attendanceRecord.Id,
                SessionId = session.Id,
                StudentId = studentId,
                Timestamp = attendanceRecord.Timestamp,
                DistanceFromClassroom = distance,
                IsLocationValid = attendanceRecord.IsLocationValid,
                CourseName = session.Course.CourseName,
                BlockGroupId = session.BlockGroupId,
                BlockSize = session.BlockSize,
                BlockTimeRanges = blockTimeRanges
            };
        }

        public async Task<List<AttendanceSessionDto>> GetTeacherActiveSessionsAsync(int teacherId)
        {
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.Classroom)
                .Include(s => s.Teacher)
                .Where(s => s.TeacherId == teacherId && s.IsActive && s.EndTime > UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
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
                AttendanceStatus = ar.IsPresent ? (ar.IsLocationValid ? "GeÃ§erli" : "Konum GeÃ§ersiz") : "DevamsÄ±z",
                IpAddress = ar.IpAddress,
                UserAgent = ar.UserAgent,
                DeviceHash = ar.DeviceHash,
            }).ToList();
        }

        public async Task<List<AttendanceSessionDto>> GetTeacherCoursesWithStatusAsync(int teacherId)
        {
            var result = new List<AttendanceSessionDto>();
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            var today = now.Date;
            var currentDayOfWeek = (int)now.DayOfWeek;

            var courses = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            var todayActiveSessions = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.IsActive && s.StartTime.Date == today && s.EndTime > now)
                .Select(s => new
                {
                    s.Id,
                    s.CourseId,
                    s.ClassroomId,
                    s.TeacherId,
                    s.StartTime,
                    s.EndTime,
                    s.SessionCode,
                    s.QrCodeData,
                    s.CodeValidityDuration,
                    AttendeeCount = s.AttendanceRecords.Count()
                })
                .ToListAsync();

            foreach (var course in courses)
            {
                if (course.Teacher == null)
                {
                    Console.Error.WriteLine($"Teacher is null for CourseId: {course.Id}. Skipping.");
                    continue;
                }

                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == currentDayOfWeek)
                    .OrderBy(st => st.StartTime)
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

                    var activeSession = todayActiveSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == template.ClassroomId &&
                        s.StartTime >= sessionStart.AddMinutes(-15) &&
                        s.StartTime <= sessionEnd);

                    var currentTime = TimeOnly.FromDateTime(now);
                    var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                    var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);
                    var earliestStart = templateStartTime.AddMinutes(-15);

                    var canStart = currentTime >= earliestStart && currentTime <= templateEndTime;

                    if (activeSession != null)
                    {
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
                            AttendeeCount = activeSession.AttendeeCount,
                            TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                            SessionType = template.SessionType,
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

                var todaySingleSessions = course.SingleSessions
                    .Where(ss => ss.IsActive && ss.StartDateTime.Date == today)
                    .OrderBy(ss => ss.StartDateTime)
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
                            AttendeeCount = activeSession.AttendeeCount,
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

            session.IsActive = false;
            session.EndTime = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<AttendanceRecordDto>> GetStudentUnexcusedAttendanceRecordsAsync(int studentId)
        {
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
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
                    SessionDate = ar.Session.StartTime,
                    IpAddress = ar.IpAddress,
                    UserAgent = ar.UserAgent,
                    DeviceHash = ar.DeviceHash,
                })
                .ToListAsync();

            return unexcusedRecords;
        }

        public string GenerateAttendanceCode()
        {
            return GenerateSessionCode();
        }

        public async Task<AttendanceSessionDto> RefreshQRCodeAsync(int sessionId, int teacherId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(s => s.Classroom)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
            {
                throw new InvalidOperationException("Oturum bulunamadÄ±.");
            }

            if (session.Course.TeacherId != teacherId)
            {
                throw new UnauthorizedAccessException("Bu oturumun QR kodunu yenileme yetkiniz yok.");
            }

            if (!session.IsActive)
            {
                throw new InvalidOperationException("Sona ermiÅŸ oturumun QR kodu yenilenemez.");
            }

            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            if (now > session.EndTime)
            {
                throw new InvalidOperationException("SÃ¼resi dolmuÅŸ oturumun QR kodu yenilenemez.");
            }

            var oldSessionCode = session.SessionCode;
            var newSessionCode = await GenerateUniqueSessionCodeAsync();

            var newQrData = GenerateQRData(session.Id, session.CourseId, newSessionCode, session.EndTime);

            session.SessionCode = newSessionCode;
            session.QrCodeData = newQrData;

            await _context.SaveChangesAsync();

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
                    OldSessionCode = oldSessionCode,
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
                AttendanceRate = 0,
                CanStartAttendance = false,
                SessionType = session.SessionType,
                CreatedDate = session.CreatedDate
            };
        }


        public async Task<List<UpcomingSessionDto>> GetUpcomingSessionsAsync(int teacherId)
        {
            var now = GetLocalNow();
            var today = now.Date;
            var currentDayOfWeek = (int)now.DayOfWeek;
            var currentTime = TimeOnly.FromDateTime(now);

            var utcNow = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            var turkeyOffset = _timeService.GetUtcOffset();
            var todayStartInUtc = today.Add(-turkeyOffset);
            var todayEndInUtc = todayStartInUtc.AddDays(1);

            var courses = await _context.Courses
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive &&
                    ss.StartDateTime >= todayStartInUtc && ss.StartDateTime < todayEndInUtc))
                    .ThenInclude(ss => ss.Classroom)
                .Include(c => c.ExamSessions.Where(es => es.IsActive &&
                    es.StartDateTime >= todayStartInUtc && es.StartDateTime < todayEndInUtc))
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            var todayActiveSessions = await _context.AttendanceSessions
                .Where(s => s.IsActive &&
                           s.StartTime >= todayStartInUtc &&
                           s.StartTime < todayEndInUtc &&
                           s.EndTime > utcNow &&
                           s.TeacherId == teacherId)
                .ToListAsync();

            var todayFinalizedSessions = await _context.AttendanceSessions
                .Where(s => s.IsFinalized &&
                           s.StartTime >= todayStartInUtc &&
                           s.StartTime < todayEndInUtc &&
                           s.TeacherId == teacherId)
                .ToListAsync();

            var result = new List<UpcomingSessionDto>();

            foreach (var course in courses)
            {
                if (course.ExamSessions != null && course.ExamSessions.Any())
                    continue;

                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == currentDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    if (template.Classroom == null) continue;

                    var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                    var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);

                    var templateStartUtc = today.Add(template.StartTime).Add(-turkeyOffset);
                    var templateEndUtc = today.Add(template.EndTime).Add(-turkeyOffset);

                    var earliestStart = templateStartTime.AddMinutes(-30);

                    var sessionDateTime = today.Add(template.StartTime);
                    var minutesUntilStart = (sessionDateTime - now).TotalMinutes;

                    var activeSession = todayActiveSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == template.ClassroomId &&
                        s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                        s.StartTime <= templateEndUtc);

                    var finalizedSession = todayFinalizedSessions.FirstOrDefault(s =>
                        s.CourseId == course.Id &&
                        s.ClassroomId == template.ClassroomId &&
                        s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                        s.StartTime <= templateEndUtc);

                    var canStart = currentTime >= earliestStart &&
                                   currentTime <= templateEndTime &&
                                   activeSession == null &&
                                   finalizedSession == null;

                    if (currentTime > templateEndTime && activeSession == null && finalizedSession == null)
                        continue;

                    var blockedSession = activeSession ?? finalizedSession;
                    var isBlockMember = blockedSession?.BlockGroupId != null;
                    var isBlockOwner = isBlockMember && blockedSession!.Id == blockedSession.BlockOwnerSessionId;
                    var canStartFinal = canStart && !(isBlockMember && !isBlockOwner);

                    result.Add(new UpcomingSessionDto
                    {
                        SessionTemplateId = template.Id,
                        CourseId = course.Id,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        ClassroomName = template.Classroom.Name,
                        BuildingName = template.Classroom.BuildingName,
                        Latitude = template.Classroom.Latitude,
                        Longitude = template.Classroom.Longitude,
                        SessionType = template.SessionType,
                        StartTime = templateStartTime.ToString("HH:mm"),
                        EndTime = templateEndTime.ToString("HH:mm"),
                        DurationMinutes = (int)(template.EndTime - template.StartTime).TotalMinutes,
                        Tolerance = template.Classroom.Tolerance,
                        CanStart = canStartFinal,
                        MinutesUntilStart = minutesUntilStart,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        IsFinalized = finalizedSession != null,
                        BlockGroupId = blockedSession?.BlockGroupId,
                        IsBlockMember = isBlockMember,
                        IsBlockOwner = isBlockOwner,
                        BlockSize = blockedSession?.BlockSize
                    });
                }

                foreach (var single in course.SingleSessions)
                {
                    if (single.Classroom == null) continue;

                    var singleStartLocal = _timeService.ToLocalTime(single.StartDateTime);
                    var singleEndLocal = _timeService.ToLocalTime(single.EndDateTime);
                    var singleStartTime = TimeOnly.FromDateTime(singleStartLocal);
                    var singleEndTime = TimeOnly.FromDateTime(singleEndLocal);
                    var earliestStart = singleStartTime.AddMinutes(-30);
                    var minutesUntilStart = (singleStartLocal - now).TotalMinutes;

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

                    if (currentTime > singleEndTime && activeSession == null && finalizedSession == null)
                        continue;

                    result.Add(new UpcomingSessionDto
                    {
                        SessionTemplateId = 0,
                        CourseId = course.Id,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        ClassroomName = single.Classroom.Name,
                        BuildingName = single.Classroom.BuildingName,
                        Latitude = single.Classroom.Latitude,
                        Longitude = single.Classroom.Longitude,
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

        public async Task<AttendanceSessionDto> StartAttendanceFromTemplateAsync(int sessionTemplateId, int teacherId, int durationMinutes)
        {
            var localNow = GetLocalNow();
            var today = localNow.Date;
            var currentTime = TimeOnly.FromDateTime(localNow);
            var currentDayOfWeek = (int)localNow.DayOfWeek;
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            var template = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .FirstOrDefaultAsync(st => st.Id == sessionTemplateId && st.IsActive);

            if (template == null)
            {
                throw new ArgumentException("Oturum ÅŸablonu bulunamadÄ±.");
            }

            if (template.Course.TeacherId != teacherId)
            {
                throw new UnauthorizedAccessException("Bu oturum iÃ§in yoklama baÅŸlatma yetkiniz yok.");
            }

            if (template.DayOfWeek != currentDayOfWeek)
            {
                throw new InvalidOperationException("Bu oturum bugÃ¼n iÃ§in planlanmamÄ±ÅŸ.");
            }

            var templateStartDateTime = today.Add(template.StartTime);
            var templateEndDateTime = today.Add(template.EndTime);
            if (templateEndDateTime <= templateStartDateTime)
                templateEndDateTime = templateEndDateTime.AddDays(1);

            var earliestStartDateTime = templateStartDateTime.AddMinutes(-30);
            var latestStartDateTime = templateEndDateTime.AddMinutes(15);

            if (localNow < earliestStartDateTime)
            {
                var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                throw new InvalidOperationException(
                    $"Yoklama oturum saatinden en fazla 30 dakika Ã¶nce baÅŸlatÄ±labilir. " +
                    $"Oturum saati: {templateStartTime:HH\\:mm}. Åu anki saat: {TimeOnly.FromDateTime(localNow):HH\\:mm}");
            }

            if (localNow > latestStartDateTime)
            {
                var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);
                throw new InvalidOperationException(
                    $"Oturum sÃ¼resi geÃ§miÅŸ. Bu oturum iÃ§in yoklama baÅŸlatÄ±lamaz. " +
                    $"Oturum bitiÅŸ saati: {templateEndTime:HH\\:mm}. Åu anki saat: {TimeOnly.FromDateTime(localNow):HH\\:mm}");
            }

            var turkeyOffset = _timeService.GetUtcOffset();
            var todayStartUtc = today.Add(-turkeyOffset);
            var todayEndUtc = todayStartUtc.AddDays(1);

            var hasExamToday = await _context.ExamSessions
                .AnyAsync(es => es.CourseId == template.CourseId && es.IsActive && 
                                es.StartDateTime >= todayStartUtc && es.StartDateTime < todayEndUtc);

            if (hasExamToday)
            {
                throw new InvalidOperationException("Bu dersin bugÃ¼n sÄ±navÄ± bulunmaktadÄ±r, normal ders oturumu baÅŸlatÄ±lamaz.");
            }

            var existingSession = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.CourseId == template.CourseId &&
                                         s.ClassroomId == template.ClassroomId &&
                                         s.IsActive &&
                                         s.StartTime.Date == today &&
                                         s.EndTime > now);

            if (existingSession != null)
            {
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
                    StartTime = DateTime.SpecifyKind(existingSession.StartTime, DateTimeKind.Utc),
                    EndTime = DateTime.SpecifyKind(existingSession.EndTime, DateTimeKind.Utc),
                    ValidityDuration = existingSession.CodeValidityDuration,
                    IsActive = true,
                    AttendeeCount = existingSession.AttendanceRecords.Count,
                    TeacherName = $"{template.Course.Teacher.FirstName} {template.Course.Teacher.LastName}",
                    SessionType = template.SessionType,
                    CanStartAttendance = false
                };
            }

            var courseSemester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == template.Course.SemesterId && s.IsActive);

            if (courseSemester == null)
            {
                throw new InvalidOperationException(
                    "Bu dersin ait olduÄŸu dÃ¶nem aktif deÄŸil veya bulunamadÄ±.");
            }

            if (now < courseSemester.StartDate || now > courseSemester.EndDate)
            {
                throw new InvalidOperationException(
                    $"DÃ¶nem tarihleri dÄ±ÅŸÄ±ndasÄ±nÄ±z. Dersin dÃ¶nemi: {courseSemester.Name} " +
                    $"({courseSemester.StartDate:dd.MM.yyyy} - {courseSemester.EndDate:dd.MM.yyyy})");
            }

            var sessionCode = await GenerateUniqueSessionCodeAsync();

            var requestedEnd = now.AddMinutes(durationMinutes);
            var templateEndUtc = _timeService.ToUtcTime(templateEndDateTime);
            var effectiveEnd = requestedEnd > templateEndUtc ? templateEndUtc : requestedEnd;
            var effectiveDuration = (int)Math.Max(1, Math.Ceiling((effectiveEnd - now).TotalMinutes));

            var attendanceSession = new AttendanceSession
            {
                CourseId = template.CourseId,
                Course = template.Course,
                ClassroomId = template.ClassroomId,
                Classroom = template.Classroom,
                TeacherId = teacherId,
                Teacher = template.Course.Teacher,
                SessionCode = sessionCode,
                QrCodeData = "",
                StartTime = now,
                EndTime = effectiveEnd,
                CodeValidityDuration = effectiveDuration,
                SessionType = template.SessionType,
                IsActive = true,
                SemesterId = template.Course.SemesterId
            };

            _context.AttendanceSessions.Add(attendanceSession);
            await _context.SaveChangesAsync();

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
                StartTime = DateTime.SpecifyKind(attendanceSession.StartTime, DateTimeKind.Utc),
                EndTime = DateTime.SpecifyKind(attendanceSession.EndTime, DateTimeKind.Utc),
                ValidityDuration = effectiveDuration,
                IsActive = true,
                AttendeeCount = 0,
                TeacherName = $"{template.Course.Teacher.FirstName} {template.Course.Teacher.LastName}",
                SessionType = template.SessionType,
                CanStartAttendance = false
            };
        }

        private async Task<bool> IsBlockFeatureEnabledAsync()
        {
            var setting = await _context.SystemSettings
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.SettingKey == "feature.blockAttendance.enabled");
            return setting != null && string.Equals(setting.SettingValue, "true", StringComparison.OrdinalIgnoreCase);
        }

        public async Task<BlockAttendanceSessionDto> StartBlockAttendanceAsync(
            int teacherId, List<int> sessionTemplateIds, int durationMinutes)
        {
            if (!await IsBlockFeatureEnabledAsync())
                throw new InvalidOperationException("Blok yoklama Ã¶zelliÄŸi ÅŸu anda etkin deÄŸil.");

            if (sessionTemplateIds == null || sessionTemplateIds.Count < 2)
                throw new InvalidOperationException("Blok iÃ§in en az 2 oturum seÃ§ilmelidir.");

            if (sessionTemplateIds.Count > 8)
                throw new InvalidOperationException("Blok en fazla 8 oturumdan oluÅŸabilir.");

            var distinctIds = sessionTemplateIds.Distinct().ToList();
            if (distinctIds.Count != sessionTemplateIds.Count)
                throw new InvalidOperationException("AynÄ± oturum ÅŸablonu birden fazla kez seÃ§ilmiÅŸ.");

            var localNow = GetLocalNow();
            var today = localNow.Date;
            var currentDayOfWeek = (int)localNow.DayOfWeek;
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            var templates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c!.Teacher)
                .Include(st => st.Classroom)
                .Where(st => distinctIds.Contains(st.Id) && st.IsActive)
                .ToListAsync();

            if (templates.Count != distinctIds.Count)
                throw new InvalidOperationException("SeÃ§ilen oturum ÅŸablonlarÄ±ndan bazÄ±larÄ± bulunamadÄ± veya pasif.");

            var firstCourseId = templates[0].CourseId;
            var firstClassroomId = templates[0].ClassroomId;
            if (templates.Any(t => t.CourseId != firstCourseId))
                throw new InvalidOperationException("Blok yoklamadaki tÃ¼m oturumlar aynÄ± derse ait olmalÄ±dÄ±r.");
            if (templates.Any(t => t.ClassroomId != firstClassroomId))
                throw new InvalidOperationException("Blok yoklamadaki tÃ¼m oturumlar aynÄ± dersliÄŸe ait olmalÄ±dÄ±r.");

            var course = templates[0].Course!;
            if (course.TeacherId != teacherId)
                throw new UnauthorizedAccessException("Bu ders iÃ§in blok yoklama baÅŸlatma yetkiniz yok.");

            if (templates.Any(t => t.DayOfWeek != currentDayOfWeek))
                throw new InvalidOperationException("Blok yoklamadaki tÃ¼m oturumlar bugÃ¼ne ait olmalÄ±dÄ±r.");
            if (templates.Any(t => t.DayOfWeek != templates[0].DayOfWeek))
                throw new InvalidOperationException("Blok yoklamadaki tÃ¼m oturumlar aynÄ± gÃ¼ne ait olmalÄ±dÄ±r.");

            var ordered = templates.OrderBy(t => t.StartTime).ToList();
            for (int i = 0; i < ordered.Count - 1; i++)
            {
                var gap = ordered[i + 1].StartTime - ordered[i].EndTime;
                if (gap > TimeSpan.FromMinutes(5) || gap < TimeSpan.FromMinutes(-5))
                    throw new InvalidOperationException(
                        $"Blok yoklamadaki oturumlar ardÄ±ÅŸÄ±k olmalÄ±dÄ±r. {TimeOnly.FromTimeSpan(ordered[i].EndTime):HH\\:mm} ile {TimeOnly.FromTimeSpan(ordered[i + 1].StartTime):HH\\:mm} arasÄ±nda boÅŸluk var.");
            }

            var firstStartLocal = today.Add(ordered[0].StartTime);
            var lastEndLocal = today.Add(ordered[^1].EndTime);
            if (lastEndLocal <= firstStartLocal)
                lastEndLocal = lastEndLocal.AddDays(1);

            var earliestStart = firstStartLocal.AddMinutes(-30);
            var latestStart = lastEndLocal.AddMinutes(15);

            if (localNow < earliestStart)
                throw new InvalidOperationException(
                    $"Blok yoklama ilk oturum saatinden en fazla 30 dakika Ã¶nce baÅŸlatÄ±labilir. Ä°lk oturum: {TimeOnly.FromTimeSpan(ordered[0].StartTime):HH\\:mm}.");

            if (localNow > latestStart)
                throw new InvalidOperationException(
                    $"Blok yoklama sÃ¼resi geÃ§miÅŸ. Son oturum bitiÅŸ saati: {TimeOnly.FromTimeSpan(ordered[^1].EndTime):HH\\:mm}.");

            var courseSemester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == course.SemesterId && s.IsActive);
            if (courseSemester == null)
                throw new InvalidOperationException("Bu dersin ait olduÄŸu dÃ¶nem aktif deÄŸil veya bulunamadÄ±.");
            if (now < courseSemester.StartDate || now > courseSemester.EndDate)
                throw new InvalidOperationException(
                    $"DÃ¶nem tarihleri dÄ±ÅŸÄ±ndasÄ±nÄ±z. Dersin dÃ¶nemi: {courseSemester.Name} ({courseSemester.StartDate:dd.MM.yyyy} - {courseSemester.EndDate:dd.MM.yyyy})");

            foreach (var t in ordered)
            {
                var memberStartLocal = today.Add(t.StartTime);
                var memberEndLocal = today.Add(t.EndTime);
                if (memberEndLocal <= memberStartLocal)
                    memberEndLocal = memberEndLocal.AddDays(1);

                var memberStartUtc = _timeService.ToUtcTime(memberStartLocal);
                var memberEndUtc = _timeService.ToUtcTime(memberEndLocal);

                var existing = await _context.AttendanceSessions
                    .AnyAsync(s => s.CourseId == t.CourseId &&
                                   s.ClassroomId == t.ClassroomId &&
                                   s.StartTime.Date == today &&
                                   s.EndTime > memberStartUtc &&
                                   s.StartTime < memberEndUtc);
                if (existing)
                    throw new InvalidOperationException(
                        $"{TimeOnly.FromTimeSpan(t.StartTime):HH\\:mm} oturumu iÃ§in zaten bir yoklama oturumu mevcut.");

                var conflict = await _conflictService.CheckAttendanceSessionConflictAsync(
                    teacherId, t.ClassroomId, memberStartUtc, memberEndUtc);
                if (conflict.HasConflict)
                    throw new InvalidOperationException(
                        $"{TimeOnly.FromTimeSpan(t.StartTime):HH\\:mm} oturumu Ã§akÄ±ÅŸma iÃ§eriyor: {conflict.Message}");
            }

            using var tx = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);

            var blockGroupId = Guid.NewGuid();
            var blockSize = (byte)ordered.Count;

            var firstStartUtc = _timeService.ToUtcTime(today.Add(ordered[0].StartTime));
            var lastEndLocalDt = today.Add(ordered[^1].EndTime);
            if (lastEndLocalDt <= today.Add(ordered[0].StartTime))
                lastEndLocalDt = lastEndLocalDt.AddDays(1);
            var lastEndUtc = _timeService.ToUtcTime(lastEndLocalDt);

            var requestedEnd = now.AddMinutes(durationMinutes);
            var ownerEffectiveEnd = requestedEnd > lastEndUtc ? lastEndUtc : requestedEnd;
            var ownerEffectiveDuration = (int)Math.Max(1, Math.Ceiling((ownerEffectiveEnd - now).TotalMinutes));

            var ownerSessionCode = await GenerateUniqueSessionCodeAsync();
            var ownerTemplate = ordered[0];
            var ownerSession = new AttendanceSession
            {
                CourseId = ownerTemplate.CourseId,
                ClassroomId = ownerTemplate.ClassroomId,
                TeacherId = teacherId,
                SessionCode = ownerSessionCode,
                QrCodeData = "",
                StartTime = now,
                EndTime = ownerEffectiveEnd,
                CodeValidityDuration = ownerEffectiveDuration,
                SessionType = ownerTemplate.SessionType,
                IsActive = true,
                SemesterId = course.SemesterId,
                BlockGroupId = blockGroupId,
                BlockSize = blockSize
            };
            _context.AttendanceSessions.Add(ownerSession);
            await _context.SaveChangesAsync();

            ownerSession.BlockOwnerSessionId = ownerSession.Id;
            ownerSession.QrCodeData = GenerateQRData(ownerSession.Id, ownerTemplate.CourseId, ownerSessionCode, ownerSession.EndTime);
            await _context.SaveChangesAsync();

            var memberSessions = new List<AttendanceSession> { ownerSession };
            for (int i = 1; i < ordered.Count; i++)
            {
                var t = ordered[i];
                var mStartLocal = today.Add(t.StartTime);
                var mEndLocal = today.Add(t.EndTime);
                if (mEndLocal <= mStartLocal) mEndLocal = mEndLocal.AddDays(1);

                var memberSession = new AttendanceSession
                {
                    CourseId = t.CourseId,
                    ClassroomId = t.ClassroomId,
                    TeacherId = teacherId,
                    SessionCode = $"BLOCK-{ownerSession.Id}-{i}",
                    QrCodeData = null,
                    StartTime = _timeService.ToUtcTime(mStartLocal),
                    EndTime = _timeService.ToUtcTime(mEndLocal),
                    CodeValidityDuration = 0,
                    SessionType = t.SessionType,
                    IsActive = false,
                    SemesterId = course.SemesterId,
                    BlockGroupId = blockGroupId,
                    BlockOwnerSessionId = ownerSession.Id,
                    BlockSize = blockSize
                };
                _context.AttendanceSessions.Add(memberSession);
                memberSessions.Add(memberSession);
            }
            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            _ = NotifyEnrolledStudentsBlockSessionStartedAsync(course.Id, course.CourseName, course.CourseCode, blockSize, firstStartUtc, lastEndUtc);

            try
            {
                await _hubContext.Clients.Group($"teacher_{teacherId}")
                    .SendAsync("BlockSessionStarted", new
                    {
                        ownerSessionId = ownerSession.Id,
                        blockGroupId,
                        memberSessionIds = memberSessions.Select(s => s.Id).ToList(),
                        blockSize
                    });
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "BlockSessionStarted SignalR event gÃ¶nderilemedi (non-fatal).");
            }

            var members = memberSessions
                .OrderBy(s => s.StartTime)
                .Select((s, idx) => new BlockMemberDto
                {
                    SessionId = s.Id,
                    SessionTemplateId = ordered.ElementAtOrDefault(idx)?.Id,
                    StartTime = DateTime.SpecifyKind(s.StartTime, DateTimeKind.Utc),
                    EndTime = DateTime.SpecifyKind(s.EndTime, DateTimeKind.Utc),
                    IsOwner = s.Id == ownerSession.Id,
                    SessionType = s.SessionType,
                    IsFinalized = false
                })
                .ToList();

            return new BlockAttendanceSessionDto
            {
                Id = ownerSession.Id,
                CourseId = course.Id,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                ClassroomId = ownerTemplate.ClassroomId,
                ClassroomName = ownerTemplate.Classroom?.Name ?? "",
                BuildingName = ownerTemplate.Classroom?.BuildingName ?? "",
                TeacherId = teacherId,
                TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "",
                SessionCode = ownerSessionCode,
                QrCodeData = ownerSession.QrCodeData,
                StartTime = DateTime.SpecifyKind(ownerSession.StartTime, DateTimeKind.Utc),
                EndTime = DateTime.SpecifyKind(ownerSession.EndTime, DateTimeKind.Utc),
                ValidityDuration = ownerEffectiveDuration,
                CodeValidityDuration = ownerEffectiveDuration,
                IsActive = true,
                AttendeeCount = 0,
                EnrolledStudentsCount = 0,
                AttendedStudentsCount = 0,
                AttendanceRate = 0,
                CanStartAttendance = false,
                SessionType = ownerTemplate.SessionType,
                CreatedDate = ownerSession.CreatedDate,
                BlockGroupId = blockGroupId,
                BlockOwnerSessionId = ownerSession.Id,
                BlockSize = blockSize,
                Members = members
            };
        }

        public async Task<List<BlockMemberDto>> GetBlockMembersAsync(int sessionId)
        {
            var session = await _context.AttendanceSessions
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Id == sessionId);
            if (session == null) throw new ArgumentException("Oturum bulunamadÄ±.");
            if (session.BlockGroupId == null) return new List<BlockMemberDto>();

            var members = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.BlockGroupId == session.BlockGroupId)
                .OrderBy(s => s.StartTime)
                .Select(s => new BlockMemberDto
                {
                    SessionId = s.Id,
                    StartTime = DateTime.SpecifyKind(s.StartTime, DateTimeKind.Utc),
                    EndTime = DateTime.SpecifyKind(s.EndTime, DateTimeKind.Utc),
                    IsOwner = s.Id == s.BlockOwnerSessionId,
                    SessionType = s.SessionType,
                    IsFinalized = s.IsFinalized
                })
                .ToListAsync();

            return members;
        }

        public async Task AutoFinalizeBlockAsync(int ownerSessionId)
        {
            var owner = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.Id == ownerSessionId);
            if (owner == null || owner.BlockGroupId == null) return;
            if (owner.BlockOwnerSessionId != owner.Id) return;

            await CloneRecordsToBlockMembersAsync(owner.BlockGroupId.Value, owner.Id, UniversiteYoklamaAPI.Helpers.TimeHelper.Now);
        }

        private async Task CloneRecordsToBlockMembersAsync(Guid blockGroupId, int ownerId, DateTime now)
        {
            var ownerRecords = await _context.AttendanceRecords
                .AsNoTracking()
                .Where(r => r.SessionId == ownerId)
                .ToListAsync();

            var members = await _context.AttendanceSessions
                .Where(s => s.BlockGroupId == blockGroupId && s.Id != ownerId)
                .ToListAsync();

            if (members.Count == 0) return;

            var membersToDelete = members.Where(m => m.StartTime > now).ToList();
            var membersToKeep = members.Where(m => m.StartTime <= now).ToList();

            if (membersToDelete.Count > 0)
            {
                _context.AttendanceSessions.RemoveRange(membersToDelete);
            }

            if (membersToKeep.Count == 0)
            {
                await _context.SaveChangesAsync();
                return;
            }

            var memberIdsToKeep = membersToKeep.Select(m => m.Id).ToList();

            var existingRecords = await _context.AttendanceRecords
                .Where(r => memberIdsToKeep.Contains(r.SessionId))
                .ToListAsync();

            var recordsToKeep = existingRecords
                .Where(r => r.MarkSource == AttendanceMarkSource.Manual || r.MarkSource == AttendanceMarkSource.AdminOverride)
                .ToList();
            var recordsToRemove = existingRecords.Except(recordsToKeep).ToList();

            if (recordsToRemove.Count > 0)
                _context.AttendanceRecords.RemoveRange(recordsToRemove);

            var clones = new List<AttendanceRecord>();
            
            foreach (var member in membersToKeep)
            {
                foreach (var or in ownerRecords)
                {
                    if (recordsToKeep.Any(r => r.SessionId == member.Id && r.StudentId == or.StudentId))
                        continue;

                    clones.Add(new AttendanceRecord
                    {
                        SessionId = member.Id,
                        StudentId = or.StudentId,
                        Timestamp = now,
                        IsPresent = or.IsPresent,
                        LocationLatitude = or.LocationLatitude,
                        LocationLongitude = or.LocationLongitude,
                        DistanceFromClassroom = or.DistanceFromClassroom,
                        IsLocationValid = or.IsLocationValid,
                        IsLocationMocked = or.IsLocationMocked,
                        LocationAccuracy = or.LocationAccuracy,
                        IsExcused = or.IsExcused,
                        Status = or.Status,
                        MarkSource = or.MarkSource,
                        MarkedByUserId = or.MarkedByUserId,
                        IpAddress = or.IpAddress,
                        UserAgent = or.UserAgent,
                        DeviceHash = or.DeviceHash
                    });
                }
            }

            if (clones.Count > 0)
                _context.AttendanceRecords.AddRange(clones);

            foreach (var member in membersToKeep)
            {
                member.IsActive = false;
                member.IsFinalized = true;
                member.EndTime = now;
            }

            await _context.SaveChangesAsync();

            try
            {
                await _hubContext.Clients.All.SendAsync("BlockSessionFinalized", new
                {
                    blockGroupId,
                    ownerSessionId = ownerId,
                    memberSessionIds = membersToKeep.Select(m => m.Id).ToList()
                });
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "BlockSessionFinalized SignalR event gÃ¶nderilemedi (non-fatal).");
            }
        }

        public async Task<LiveSessionDto> GetSessionLiveAsync(int sessionId, int teacherId)
        {
            var sessionProj = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.Id == sessionId)
                .Select(s => new
                {
                    s.Id,
                    s.TeacherId,
                    s.CourseId,
                    s.ClassroomId,
                    s.IsActive,
                    s.IsFinalized,
                    s.StartTime,
                    s.EndTime,
                    s.QrCodeData,
                    s.AutoRefreshEnabled,
                    s.SessionCode,
                    s.SessionType,
                    s.ExamSessionId,
                    s.ExamType,
                    s.CodeValidityDuration,
                    CourseName = s.Course != null ? s.Course.CourseName : "",
                    CourseCode = s.Course != null ? s.Course.CourseCode : "",
                    ClassroomName = s.Classroom != null ? s.Classroom.Name : "",
                    Records = s.AttendanceRecords.Select(ar => new
                    {
                        ar.StudentId,
                        ar.IsPresent,
                        ar.IsExcused,
                        ar.IsLocationValid,
                        ar.Timestamp,
                        ar.DistanceFromClassroom,
                        ar.Status,
                        ar.MarkSource,
                        ar.IpAddress,
                        ar.UserAgent,
                        ar.DeviceHash,
                        StudentNumber = ar.Student.StudentNumber,
                        StudentFirstName = ar.Student.FirstName,
                        StudentLastName = ar.Student.LastName,
                        StudentProfilePhotoUpdatedAt = ar.Student.ProfilePhotoUpdatedAt,
                        MarkedByFirstName = ar.MarkedBy != null ? ar.MarkedBy.FirstName : null,
                        MarkedByLastName = ar.MarkedBy != null ? ar.MarkedBy.LastName : null,
                    }).ToList()
                })
                .FirstOrDefaultAsync();

            if (sessionProj == null)
                throw new ArgumentException("Oturum bulunamadÄ±.");

            if (sessionProj.TeacherId != teacherId)
                throw new UnauthorizedAccessException("Bu oturuma eriÅŸim yetkiniz yok.");

            var enrolledStudents = await _context.StudentCourses
                .AsNoTracking()
                .Where(sc => sc.CourseId == sessionProj.CourseId && sc.IsActive)
                .Select(sc => new { sc.Student!.Id, sc.Student.StudentNumber, sc.Student.FirstName, sc.Student.LastName, sc.Student.ProfilePhotoUpdatedAt })
                .ToListAsync();

            var attendedRecords = sessionProj.Records;

            var attendedStudentIds = new HashSet<int>(attendedRecords.Select(ar => ar.StudentId));

            var attendedStudents = attendedRecords.Select(ar => new AttendedStudentDto
            {
                StudentId = ar.StudentId,
                StudentNumber = ar.StudentNumber ?? "",
                FullName = $"{ar.StudentFirstName} {ar.StudentLastName}".Trim(),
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
                MarkSource = ar.MarkSource.ToString(),
                MarkedByName = ar.MarkedByFirstName != null
                    ? $"{ar.MarkedByFirstName} {ar.MarkedByLastName}".Trim()
                    : null,
                IpAddress = ar.IpAddress,
                UserAgent = ar.UserAgent,
                DeviceHash = ar.DeviceHash,
                ProfilePhotoUpdatedAt = ar.StudentProfilePhotoUpdatedAt,
            }).ToList();

            var notAttendedStudents = enrolledStudents
                .Where(s => !attendedStudentIds.Contains(s.Id))
                .Select(s => new NotAttendedStudentDto
                {
                    StudentId = s.Id,
                    StudentNumber = s.StudentNumber ?? "",
                    FullName = $"{s.FirstName} {s.LastName}".Trim(),
                    ProfilePhotoUpdatedAt = s.ProfilePhotoUpdatedAt,
                }).ToList();

            var totalStudents = enrolledStudents.Count;
            var presentCount = attendedStudents.Count;
            var absentCount = totalStudents - presentCount;
            var attendanceRate = totalStudents > 0
                ? Math.Round((double)presentCount / totalStudents * 100.0, 1)
                : 0.0;

            var attendedRecordById = attendedRecords.ToDictionary(ar => ar.StudentId);
            var unifiedStudents = enrolledStudents.Select(s =>
            {
                if (attendedRecordById.TryGetValue(s.Id, out var rec))
                {
                    return new StudentAttendanceStatusDto
                    {
                        StudentId = s.Id,
                        StudentNumber = s.StudentNumber ?? "",
                        FullName = $"{s.FirstName} {s.LastName}".Trim(),
                        IsPresent = rec.IsPresent,
                        CheckinTime = _timeService.ToLocalTime(rec.Timestamp),
                        DistanceFromClassroom = rec.DistanceFromClassroom,
                        IsLocationValid = rec.IsLocationValid,
                        Status = (int)rec.Status,
                        StatusText = rec.Status.ToString(),
                        IsExcused = rec.IsExcused,
                        VerifiedByTeacher = rec.Status != AttendanceStatus.Pending && rec.IsPresent,
                        MarkSource = rec.MarkSource.ToString(),
                        MarkedByName = rec.MarkedByFirstName != null
                            ? $"{rec.MarkedByFirstName} {rec.MarkedByLastName}".Trim()
                            : null,
                        IpAddress = rec.IpAddress,
                        UserAgent = rec.UserAgent,
                        DeviceHash = rec.DeviceHash,
                        ProfilePhotoUpdatedAt = s.ProfilePhotoUpdatedAt,
                    };
                }
                return new StudentAttendanceStatusDto
                {
                    StudentId = s.Id,
                    StudentNumber = s.StudentNumber ?? "",
                    FullName = $"{s.FirstName} {s.LastName}".Trim(),
                    IsPresent = false,
                    CheckinTime = null,
                    DistanceFromClassroom = null,
                    IsLocationValid = false,
                    Status = (int)AttendanceStatus.Absent,
                    StatusText = AttendanceStatus.Absent.ToString(),
                    IsExcused = false,
                    VerifiedByTeacher = false,
                    MarkSource = "Qr",
                    MarkedByName = null,
                    ProfilePhotoUpdatedAt = s.ProfilePhotoUpdatedAt,
                };
            }).ToList();

            return new LiveSessionDto
            {
                Id = sessionProj.Id,
                SessionId = sessionProj.Id,
                CourseId = sessionProj.CourseId,
                CourseName = sessionProj.CourseName,
                CourseCode = sessionProj.CourseCode,
                ClassroomId = sessionProj.ClassroomId,
                ClassroomName = sessionProj.ClassroomName,
                SessionType = sessionProj.SessionType ?? "",
                StartTime = DateTime.SpecifyKind(sessionProj.StartTime, DateTimeKind.Utc),
                EndTime = DateTime.SpecifyKind(sessionProj.EndTime, DateTimeKind.Utc),
                IsActive = sessionProj.IsActive,
                IsFinalized = sessionProj.IsFinalized,
                QrCodeData = sessionProj.QrCodeData ?? "",
                SessionCode = sessionProj.SessionCode ?? "",
                QrCodeExpiry = DateTime.SpecifyKind(sessionProj.EndTime, DateTimeKind.Utc),
                ValidityDurationMinutes = sessionProj.CodeValidityDuration,
                TotalStudents = totalStudents,
                TotalEnrolled = totalStudents,
                AutoRefreshEnabled = sessionProj.AutoRefreshEnabled,
                ExamSessionId = sessionProj.ExamSessionId,
                ExamType = sessionProj.ExamType,
                PresentCount = presentCount,
                AbsentCount = absentCount,
                AttendanceRate = attendanceRate,
                AttendedStudents = attendedStudents,
                NotAttendedStudents = notAttendedStudents,
                Students = unifiedStudents,
            };
        }

        private const int MIN_REFRESH_COOLDOWN_SECONDS = 4;

        public async Task<RefreshQrResultDto> RefreshQrCodeSimpleAsync(int sessionId, int teacherId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Oturum bulunamadÄ±." };
            }

            if (session.Course.TeacherId != teacherId)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Bu oturumu yenileme yetkiniz yok." };
            }

            if (!session.IsActive)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Oturum aktif deÄŸil." };
            }

            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            if (now > session.EndTime)
            {
                return new RefreshQrResultDto { Success = false, ErrorMessage = "Oturum sÃ¼resi dolmuÅŸ." };
            }

            if (session.LastQrRefreshAt.HasValue
                && (now - session.LastQrRefreshAt.Value).TotalSeconds < MIN_REFRESH_COOLDOWN_SECONDS)
            {
                return new RefreshQrResultDto
                {
                    Success = true,
                    NewQrCodeData = session.QrCodeData ?? string.Empty,
                    NewSessionCode = session.SessionCode,
                    ExpiresAt = DateTime.SpecifyKind(session.EndTime, DateTimeKind.Utc),
                    CooldownSkipped = true
                };
            }

            var newSessionCode = await GenerateUniqueSessionCodeAsync();
            var newQrData = GenerateQRData(session.Id, session.CourseId, newSessionCode, session.EndTime);

            session.SessionCode = newSessionCode;
            session.QrCodeData = newQrData;
            session.LastQrRefreshAt = now;
            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "QR kod yenilendi (simple): SessionId={SessionId}, NewCode={NewCode}",
                sessionId, newSessionCode);

            _ = _hubContext.Clients
                .Group($"session-{session.Id}")
                .SendAsync("QrCodeRefreshed", new
                {
                    sessionId = session.Id,
                    newQrCodeData = newQrData,
                    newSessionCode = newSessionCode,
                    expiresAt = DateTime.SpecifyKind(session.EndTime, DateTimeKind.Utc),
                    refreshedAt = now
                });

            return new RefreshQrResultDto
            {
                Success = true,
                NewQrCodeData = newQrData,
                NewSessionCode = newSessionCode,
                ExpiresAt = DateTime.SpecifyKind(session.EndTime, DateTimeKind.Utc),
                CooldownSkipped = false
            };
        }

        public async Task SetAutoRefreshAsync(int sessionId, int teacherId, bool enabled)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .FirstOrDefaultAsync(s => s.Id == sessionId)
                ?? throw new KeyNotFoundException("Oturum bulunamadÄ±.");

            if (session.Course.TeacherId != teacherId)
                throw new UnauthorizedAccessException("Bu oturumu deÄŸiÅŸtirme yetkiniz yok.");
            if (!session.IsActive)
                throw new InvalidOperationException("Oturum aktif deÄŸil.");
            if (UniversiteYoklamaAPI.Helpers.TimeHelper.Now > session.EndTime)
                throw new InvalidOperationException("Oturum sÃ¼resi dolmuÅŸ.");

            session.AutoRefreshEnabled = enabled;
            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "Otomatik QR yenileme {State}: SessionId={SessionId}, TeacherId={TeacherId}",
                enabled ? "AKTIF" : "PASIF", sessionId, teacherId);

            _ = _hubContext.Clients
                .Group($"session-{session.Id}")
                .SendAsync("AutoRefreshToggled", new
                {
                    sessionId = session.Id,
                    enabled = enabled,
                    toggledAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                });
        }

        public async Task<FinalizeAttendanceResultDto> FinalizeAttendanceAsync(int sessionId, int teacherId, FinalizeAttendanceDto dto)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Course)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new KeyNotFoundException("Oturum bulunamadÄ±.");

            if (session.TeacherId != teacherId)
                throw new UnauthorizedAccessException("Bu oturumu sonlandÄ±rma yetkiniz yok.");

            if (session.IsFinalized)
                throw new InvalidOperationException("Bu oturum zaten sonuÃ§landÄ±rÄ±lmÄ±ÅŸ.");

            if (session.BlockGroupId != null && session.BlockOwnerSessionId != session.Id)
                throw new InvalidOperationException("Bu oturum bir blok yoklamasÄ±nÄ±n parÃ§asÄ±dÄ±r; sadece blok sahibi sonuÃ§landÄ±rÄ±labilir.");

            var isBlockOwner = session.BlockGroupId != null && session.BlockOwnerSessionId == session.Id;
            Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction? blockTx = null;
            if (isBlockOwner)
                blockTx = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);

            var enrolledStudentIds = await _context.StudentCourses
                .Where(sc => sc.CourseId == session.CourseId && sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToListAsync();

            var verifiedSet = new HashSet<int>(dto.VerifiedStudentIds);
            int verifiedCount = 0;
            int rejectedCount = 0;
            int absentCount = 0;

            var manuallyMarkedIds = new List<int>();

            const int LATE_TOLERANCE_MINUTES = 15;
            const int TOO_LATE_THRESHOLD_MINUTES = 30;

            foreach (var record in session.AttendanceRecords)
            {
                if (verifiedSet.Contains(record.StudentId))
                {
                    record.IsPresent = true;

                    if (!record.IsLocationValid)
                    {
                        record.IsLocationValid = true;
                        record.Status = AttendanceStatus.PresentOnTime;
                        record.MarkSource = AttendanceMarkSource.Manual;
                        record.MarkedByUserId = teacherId;
                        manuallyMarkedIds.Add(record.StudentId);
                    }
                    else
                    {
                        var minutesLate = (record.Timestamp - session.StartTime).TotalMinutes;

                        if (minutesLate <= 0)
                            record.Status = AttendanceStatus.PresentOnTime;
                        else if (minutesLate <= LATE_TOLERANCE_MINUTES)
                            record.Status = AttendanceStatus.PresentLate;
                        else if (minutesLate <= TOO_LATE_THRESHOLD_MINUTES)
                            record.Status = AttendanceStatus.PresentTooLate;
                        else
                            record.Status = AttendanceStatus.PresentTooLate;

                    }

                    verifiedCount++;
                }
                else
                {
                    record.IsPresent = false;
                    record.MarkSource = AttendanceMarkSource.Manual;
                    record.MarkedByUserId = teacherId;

                    if (!record.IsLocationValid)
                    {
                        record.Status = AttendanceStatus.PresentInvalidLocation;
                    }
                    else
                    {
                        record.Status = AttendanceStatus.Absent;
                    }

                    rejectedCount++;
                }
            }

            var existingStudentIds = session.AttendanceRecords.Select(r => r.StudentId).ToHashSet();
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            foreach (var studentId in enrolledStudentIds)
            {
                if (!existingStudentIds.Contains(studentId))
                {
                    if (verifiedSet.Contains(studentId))
                    {
                        _context.AttendanceRecords.Add(new AttendanceRecord
                        {
                            SessionId = sessionId,
                            StudentId = studentId,
                            Timestamp = now,
                            IsPresent = true,
                            IsLocationValid = true,
                            Status = AttendanceStatus.PresentOnTime,
                            MarkSource = AttendanceMarkSource.Manual,
                            MarkedByUserId = teacherId,
                        });
                        manuallyMarkedIds.Add(studentId);
                        verifiedCount++;
                    }
                    else
                    {
                        _context.AttendanceRecords.Add(new AttendanceRecord
                        {
                            SessionId = sessionId,
                            StudentId = studentId,
                            Timestamp = now,
                            IsPresent = false,
                            IsLocationValid = false,
                            Status = AttendanceStatus.Absent,
                            MarkSource = AttendanceMarkSource.Qr,
                        });
                        absentCount++;
                    }
                }
            }

            if (manuallyMarkedIds.Count > 0)
            {
                _context.AuditLogs.Add(new AuditLog
                {
                    UserId = teacherId,
                    Action = AuditActions.AttendanceManuallyMarked,
                    EntityType = "AttendanceSession",
                    EntityId = sessionId,
                    IsSuccess = true,
                    Details = System.Text.Json.JsonSerializer.Serialize(new
                    {
                        SessionId = sessionId,
                        CourseId = session.CourseId,
                        CourseName = session.Course?.CourseName,
                        ManuallyMarkedStudentIds = manuallyMarkedIds,
                        ManuallyMarkedCount = manuallyMarkedIds.Count,
                        TeacherId = teacherId,
                    }),
                    CreatedAt = now
                });
            }

            session.IsActive = false;
            session.EndTime = now;
            session.IsFinalized = true;

            await _context.SaveChangesAsync();

            if (isBlockOwner && session.BlockGroupId.HasValue)
            {
                await CloneRecordsToBlockMembersAsync(session.BlockGroupId.Value, session.Id, now);

                _context.AuditLogs.Add(new AuditLog
                {
                    UserId = teacherId,
                    Action = AuditActions.BlockAttendanceFinalized,
                    EntityType = "AttendanceSession",
                    EntityId = sessionId,
                    IsSuccess = true,
                    Details = System.Text.Json.JsonSerializer.Serialize(new
                    {
                        BlockGroupId = session.BlockGroupId,
                        OwnerSessionId = session.Id,
                        BlockSize = session.BlockSize,
                        TeacherId = teacherId,
                    }),
                    CreatedAt = now
                });
                await _context.SaveChangesAsync();

                if (blockTx != null)
                {
                    await blockTx.CommitAsync();
                    await blockTx.DisposeAsync();
                }
            }

            _logger.LogInformation(
                "Yoklama sonuÃ§landÄ±rÄ±ldÄ±: SessionId={SessionId}, Verified={Verified}, Rejected={Rejected}, Absent={Absent}, ManuallyMarked={Manual}, IsBlockOwner={IsBlock}",
                sessionId, verifiedCount, rejectedCount, absentCount, manuallyMarkedIds.Count, isBlockOwner);

            return new FinalizeAttendanceResultDto
            {
                VerifiedCount = verifiedCount,
                RejectedCount = rejectedCount,
                AbsentCount = absentCount
            };
        }


        public async Task<AdminAttendanceUpdateResultDto> AdminBulkUpdateAttendanceAsync(
            AdminBulkUpdateAttendanceDto dto, int adminId)
        {
            var result = new AdminAttendanceUpdateResultDto();

            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.AttendanceRecords)
                    .ThenInclude(ar => ar.Excuse)
                .FirstOrDefaultAsync(s => s.Id == dto.SessionId);

            if (session == null)
                throw new KeyNotFoundException("Oturum bulunamadÄ±.");

            var admin = await _context.Users.FindAsync(adminId);
            if (admin == null)
                throw new UnauthorizedAccessException("Admin bulunamadÄ±.");

            if (session.Course?.DepartmentId != null && admin.DepartmentId != session.Course.DepartmentId)
                throw new UnauthorizedAccessException("Bu oturum sizin bÃ¶lÃ¼mÃ¼nÃ¼ze ait deÄŸil.");

            {
                var currentSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsCurrent && s.IsActive);

                if (currentSemester == null || session.SemesterId != currentSemester.Id)
                    throw new InvalidOperationException("Sadece aktif dÃ¶nemdeki oturumlarÄ±n yoklamasÄ± deÄŸiÅŸtirilebilir.");
            }

            var recordMap = session.AttendanceRecords.ToDictionary(r => r.Id);

            try
            {
                foreach (var update in dto.Updates)
                {
                    if (!recordMap.TryGetValue(update.RecordId, out var record))
                    {
                        result.Errors.Add($"KayÄ±t {update.RecordId} bulunamadÄ±.");
                        result.FailedCount++;
                        continue;
                    }

                    if (record.Status == update.NewStatus)
                        continue;

                    var oldStatus = record.Status;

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
                            if (record.Excuse != null && record.Excuse.Status == ExcuseStatus.Pending)
                            {
                                record.Excuse.Status = ExcuseStatus.Approved;
                                record.Excuse.ReviewedBy = adminId;
                                record.Excuse.ReviewedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                                record.Excuse.AdminResponse = "Yoklama yÃ¶netimi Ã¼zerinden otomatik onaylandÄ±.";
                            }
                            break;

                        default:
                            result.Errors.Add($"KayÄ±t {update.RecordId}: GeÃ§ersiz durum deÄŸeri.");
                            result.FailedCount++;
                            continue;
                    }

                    if (oldStatus == AttendanceStatus.Excused && update.NewStatus != AttendanceStatus.Excused)
                    {
                        if (record.Excuse != null && record.Excuse.Status == ExcuseStatus.Approved)
                        {
                            record.Excuse.Status = ExcuseStatus.Rejected;
                            record.Excuse.AdminResponse = $"Admin tarafÄ±ndan yoklama durumu deÄŸiÅŸtirildi: {update.Reason ?? "Belirtilmedi"}";
                            record.Excuse.ReviewedBy = adminId;
                            record.Excuse.ReviewedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                        }
                    }

                    _context.AttendanceRecords.Update(record);
                    result.UpdatedCount++;

                    _logger.LogInformation(
                        "Admin {AdminId} yoklama durumunu gÃ¼ncelledi: RecordId={RecordId}, {OldStatus} â†’ {NewStatus}, Reason={Reason}",
                        adminId, record.Id, oldStatus, update.NewStatus, update.Reason ?? "-");
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Admin {AdminId} toplu yoklama gÃ¼ncelledi: SessionId={SessionId}, Updated={Updated}, Failed={Failed}",
                    adminId, dto.SessionId, result.UpdatedCount, result.FailedCount);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin {AdminId} toplu yoklama gÃ¼ncelleme hatasÄ±: SessionId={SessionId}", adminId, dto.SessionId);
                throw;
            }

            return result;
        }
    }
}
