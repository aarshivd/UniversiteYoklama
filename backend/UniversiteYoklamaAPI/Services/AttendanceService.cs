using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class AttendanceService : IAttendanceService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<AttendanceService> _logger; // ✅ Task 4: Logger for QR refresh
        private readonly ILocationService _locationService; // ✅ Task 9: Centralized location service

        public AttendanceService(
            ApplicationDbContext context,
            ILogger<AttendanceService> logger,
            ILocationService locationService)
        {
            _context = context;
            _logger = logger;
            _locationService = locationService;
        }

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

            // ✅ FIX: Use DateTime.UtcNow for timezone safety
            var now = DateTime.UtcNow;
            var today = now.Date;
            var currentDayOfWeek = (int)now.DayOfWeek;
            if (currentDayOfWeek == 0) currentDayOfWeek = 7;

            // Aktif oturum kontrolü - Aynı ders için bugün aktif oturum var mı?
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
                    StartTime = existingSession.StartTime,
                    EndTime = existingSession.EndTime,
                    ValidityDuration = existingSession.CodeValidityDuration,
                    IsActive = true,
                    AttendeeCount = existingSession.AttendanceRecords.Count,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    SessionType = existingSession.SessionType,
                    CanStartAttendance = false
                };
            }

            // Ders saatinde başlatma kontrolü
            var currentTime = TimeOnly.FromDateTime(now);

            // ŞU ANDA HANGİ OTURUM AKTİF OLMALI?
            Console.WriteLine($"[StartSession Debug] Searching for session - DayOfWeek: {currentDayOfWeek}, ClassroomId: {classroomId}, CurrentTime: {currentTime:HH:mm}");
            Console.WriteLine($"[StartSession Debug] Available Templates Count: {course.SessionTemplates.Count}");

            foreach (var template in course.SessionTemplates)
            {
                Console.WriteLine($"[StartSession Debug] Template - Id: {template.Id}, DayOfWeek: {template.DayOfWeek}, ClassroomId: {template.ClassroomId}, StartTime: {template.StartTime}, EndTime: {template.EndTime}, IsActive: {template.IsActive}");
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

                // 15 dakika önceden başlatılabilir
                var earliestStart = templateStartTime.AddMinutes(-15);
                var latestStart = templateEndTime;

                canStart = currentTime >= earliestStart && currentTime <= latestStart;
                sessionStart = today.Add(matchingTemplate.StartTime);
                sessionEnd = today.Add(matchingTemplate.EndTime);
                sessionType = matchingTemplate.SessionType;

                Console.WriteLine($"[StartSession Debug] Template Found - StartTime: {templateStartTime:HH:mm}, EndTime: {templateEndTime:HH:mm}, EarliestStart: {earliestStart:HH:mm}, CurrentTime: {currentTime:HH:mm}, CanStart: {canStart}");

                if (!canStart)
                {
                    throw new InvalidOperationException(
                        $"Bu oturum için yoklama henüz başlatılamaz. " +
                        $"Oturum saati: {templateStartTime:HH\\:mm} - {templateEndTime:HH\\:mm}. " +
                        $"Yoklama oturumu başlamadan 15 dakika önce veya oturum süresince başlatılabilir. " +
                        $"Şu anki saat: {currentTime:HH\\:mm}");
                }
            }
            else if (matchingSingle != null)
            {
                // Single oturumu var
                var singleStartTime = TimeOnly.FromDateTime(matchingSingle.StartDateTime);
                var singleEndTime = TimeOnly.FromDateTime(matchingSingle.EndDateTime);

                var earliestStart = singleStartTime.AddMinutes(-15);
                var latestStart = singleEndTime;

                canStart = currentTime >= earliestStart && currentTime <= latestStart;
                sessionStart = matchingSingle.StartDateTime;
                sessionEnd = matchingSingle.EndDateTime;
                sessionType = matchingSingle.SessionType;

                if (!canStart)
                {
                    throw new InvalidOperationException(
                        $"Bu oturum için yoklama henüz başlatılamaz. " +
                        $"Oturum saati: {singleStartTime:HH\\:mm} - {singleEndTime:HH\\:mm}. " +
                        $"Yoklama oturumu başlamadan 15 dakika önce veya oturum süresince başlatılabilir. " +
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
                IsActive = true
            };

            _context.AttendanceSessions.Add(attendanceSession);
            await _context.SaveChangesAsync();

            // ŞİMDİ Session ID ve Course ID ile QR Data oluştur
            var qrData = GenerateQRData(attendanceSession.Id, courseId, sessionCode, attendanceSession.EndTime);
            attendanceSession.QrCodeData = qrData;

            await _context.SaveChangesAsync();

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
                StartTime = attendanceSession.StartTime,
                EndTime = attendanceSession.EndTime,
                ValidityDuration = validityDurationMinutes,
                IsActive = true,
                AttendeeCount = 0,
                TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                SessionType = sessionType,
                CanStartAttendance = false
            };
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
            // ✅ FIX: Use cryptographically secure token and UTC timestamps
            using var rng = RandomNumberGenerator.Create();
            var tokenBytes = new byte[16];
            rng.GetBytes(tokenBytes);

            var data = new
            {
                SessionId = sessionId,
                CourseId = courseId,
                SessionCode = sessionCode,
                GeneratedAt = DateTime.UtcNow,  // ✅ UTC
                ExpiresAt = endTime,             // ✅ Include expiry
                Token = Convert.ToBase64String(tokenBytes) // ✅ Cryptographically secure
            };

            return System.Text.Json.JsonSerializer.Serialize(data);
        }
        public async Task<AttendanceRecordDto> SubmitAttendanceAsync(SubmitAttendanceDto submitDto, int studentId)
        {
            // QR kod verisini parse et
            QrCodeDataDto? qrData;
            try
            {
                qrData = JsonSerializer.Deserialize<QrCodeDataDto>(submitDto.QrCodeData);
                if (qrData == null) throw new Exception("Invalid QR data");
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

            // ✅ LATE ARRIVAL TRACKING: Geç kalma durumunu hesapla
            var minutesLate = (now - session.StartTime).TotalMinutes;

            // Configurable tolerances (TODO: Move to SystemSettings in Task 10)
            const int LATE_TOLERANCE_MINUTES = 15;
            const int TOO_LATE_THRESHOLD_MINUTES = 30;

            AttendanceStatus status;
            if (!isValidLocation)
            {
                status = AttendanceStatus.PresentInvalidLocation;
            }
            else if (minutesLate <= 0)
            {
                // Zamanında veya erken geldi
                status = AttendanceStatus.PresentOnTime;
            }
            else if (minutesLate <= LATE_TOLERANCE_MINUTES)
            {
                // Geç kaldı ama tolerans içinde
                status = AttendanceStatus.PresentLate;
            }
            else if (minutesLate <= TOO_LATE_THRESHOLD_MINUTES)
            {
                // Çok geç kaldı
                status = AttendanceStatus.PresentTooLate;
            }
            else
            {
                // Aşırı geç (30 dakikadan fazla)
                status = AttendanceStatus.PresentTooLate;
            }

            // ✅ FIX: Use DateTime.UtcNow for timestamp
            var attendanceRecord = new AttendanceRecord
            {
                SessionId = session.Id,
                StudentId = studentId,
                Timestamp = now,
                LocationLatitude = submitDto.LocationLatitude,
                LocationLongitude = submitDto.LocationLongitude,
                DistanceFromClassroom = (decimal?)distance,
                IsLocationValid = isValidLocation,
                IsPresent = true,
                Status = status  // ✅ NEW: Late arrival status
            };

            _context.AttendanceRecords.Add(attendanceRecord);
            await _context.SaveChangesAsync();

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
                StartTime = s.StartTime,
                EndTime = s.EndTime,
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
            var currentDayOfWeek = (int)now.DayOfWeek;
            if (currentDayOfWeek == 0) currentDayOfWeek = 7;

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
                            StartTime = activeSession.StartTime,
                            EndTime = activeSession.EndTime,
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
                            StartTime = activeSession.StartTime,
                            EndTime = activeSession.EndTime,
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
                            StartTime = single.StartDateTime,
                            EndTime = single.EndDateTime,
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
                StartTime = session.StartTime,
                EndTime = session.EndTime,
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
    }
}