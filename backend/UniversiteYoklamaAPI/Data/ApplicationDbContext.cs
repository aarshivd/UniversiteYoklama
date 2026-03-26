using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Models;
using System; // DateTime için eklendi

namespace UniversiteYoklamaAPI.Data
{
    public partial class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Faculty> Faculties { get; set; } // Eklendi
        public DbSet<Department> Departments { get; set; }
        public DbSet<Classroom> Classrooms { get; set; }
        public DbSet<Course> Courses { get; set; }
        public DbSet<StudentCourse> StudentCourses { get; set; }
        public DbSet<AttendanceSession> AttendanceSessions { get; set; }
        public DbSet<AttendanceRecord> AttendanceRecords { get; set; }
        public DbSet<AttendanceAttempt> AttendanceAttempts { get; set; }
        public DbSet<SystemSetting> SystemSettings { get; set; }
        public DbSet<Excuse> Excuses { get; set; }
        public DbSet<ExcuseFile> ExcuseFiles { get; set; } = null!;
        public DbSet<SessionTemplate> SessionTemplates { get; set; } = null!;
        public DbSet<SingleSession> SingleSessions { get; set; } = null!;
        public DbSet<SessionTemplateOverride> SessionTemplateOverrides { get; set; } = null!;
        public DbSet<StudentDevice> StudentDevices { get; set; } = null!;
        public DbSet<DeviceChangeRequest> DeviceChangeRequests { get; set; } = null!;
        public DbSet<AuditLog> AuditLogs { get; set; } = null!;
        public DbSet<Semester> Semesters { get; set; } = null!;
        public DbSet<CourseSemester> CourseSemesters { get; set; } = null!;
        public DbSet<StudentWebAuthnCredential> WebAuthnCredentials { get; set; } = null!;
        public DbSet<WebAuthnChallenge> WebAuthnChallenges { get; set; } = null!;
        public DbSet<Notification> Notifications { get; set; } = null!;
        public DbSet<AuditLogArchive> AuditLogArchives { get; set; } = null!;
        public DbSet<ExamSession> ExamSessions { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            
            // User konfigürasyonu - GÜNCELLENDİ
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasIndex(e => e.Email).IsUnique().HasFilter("[IsActive] = 1");
                entity.Property(e => e.UserType).HasConversion<string>();
                
                // Faculty ilişkisi
                entity.HasOne(u => u.Faculty)
                    .WithMany(f => f.Users)
                    .HasForeignKey(u => u.FacultyId)
                    .OnDelete(DeleteBehavior.SetNull);
                    
                // Department ilişkisi
                entity.HasOne(u => u.Department)
                    .WithMany(d => d.Users)
                    .HasForeignKey(u => u.DepartmentId)
                    .OnDelete(DeleteBehavior.SetNull);

                // YENİ: Promoter (Terfi eden kullanıcı) ilişkisi
                entity.HasOne(u => u.Promoter)
                    .WithMany()
                    .HasForeignKey(u => u.PromotedBy)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // Faculty konfigürasyonu - YENİ EKLENDİ
            modelBuilder.Entity<Faculty>(entity =>
            {
                entity.HasIndex(e => e.Name).IsUnique().HasFilter("[IsActive] = 1");
                entity.HasIndex(e => e.Code).IsUnique().HasFilter("[IsActive] = 1");
                
                // YENİ: Dean (Dekan - SuperAdmin) ilişkisi
                entity.HasOne(f => f.Dean)
                    .WithMany()
                    .HasForeignKey(f => f.DeanId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // Department konfigürasyonu - GÜNCELLENDİ
            modelBuilder.Entity<Department>(entity =>
            {
                entity.HasIndex(e => new { e.FacultyId, e.Name }).IsUnique().HasFilter("[IsActive] = 1");
                
                entity.HasOne(d => d.Faculty)
                    .WithMany(f => f.Departments)
                    .HasForeignKey(d => d.FacultyId)
                    .OnDelete(DeleteBehavior.Restrict); // Fakülte silinirse, bağlı bölümler varsa silmeyi engelle
            });

            // Faculty seed data - YENİ EKLENDİ
            modelBuilder.Entity<Faculty>().HasData(
                new
                {
                    Id = 1,
                    Name = "Mühendislik ve Doğa Bilimleri Fakültesi",
                    Code = "MDF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 2,
                    Name = "Sağlık Bilimleri Fakültesi",
                    Code = "SBF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 4,
                    Name = "Sanat, Tasarım ve Mimarlık Fakültesi",
                    Code = "STMF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 5,
                    Name = "Sosyal ve Beşeri Bilimler Fakültesi",
                    Code = "SBBF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 6,
                    Name = "Tıp Fakültesi",
                    Code = "TF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 7,
                    Name = "Ziraat Fakültesi",
                    Code = "ZF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 8,
                    Name = "", // İsim boş gelmişti, burayı kontrol etmeniz gerekebilir
                    Code = "İF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                }
            );

            // Department seed data - Mühendislik Bölümleri - GÜNCELLENDİ (FacultyId eklendi)
            modelBuilder.Entity<Department>().HasData(
                new
                {
                    Id = 1,
                    Name = "Bilgisayar Mühendisliği",
                    Code = "BM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 2,
                    Name = "Biyomühendislik",
                    Code = "YM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 3,
                    Name = "Elektrik-Elektronik Mühendisliği",
                    Code = "EEM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 4,
                    Name = "İnşaat Mühendisliği",
                    Code = "EM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 5,
                    Name = "Mühendislik Temel Bilimleri",
                    Code = "MM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 6,
                    Name = "Yazılım Mühendisliği",
                    Code = "İM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                }
            );

            // İşletme Fakültesi Bölümleri - YENİ EKLENDİ
            modelBuilder.Entity<Department>().HasData(
                new
                {
                    Id = 8,
                    Name = "İşletme",
                    Code = "İŞL",
                    FacultyId = 2,
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 9,
                    Name = "İktisat",
                    Code = "İKT",
                    FacultyId = 2,
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 10,
                    Name = "Uluslararası Ticaret ve Finansman",
                    Code = "UTF",
                    FacultyId = 2,
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                }
            );

            // Course konfigürasyonu
            modelBuilder.Entity<Course>(entity =>
            {
                entity.ToTable("Courses");
                
                entity.HasIndex(e => e.CourseCode)
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_Courses_CourseCode");
                
                entity.HasIndex(e => new { e.DepartmentId, e.IsActive })
                    .HasDatabaseName("IX_Courses_Department_Active");
                
                entity.Property(e => e.CourseName)
                    .HasMaxLength(100)
                    .IsRequired();
                
                entity.Property(e => e.CourseCode)
                    .HasMaxLength(20)
                    .IsRequired();
                
                entity.Property(e => e.CourseType)
                    .HasMaxLength(20)
                    .IsRequired()
                    .HasDefaultValue("Both");
                
                entity.HasOne(c => c.Teacher)
                    .WithMany(u => u.TeacherCourses)
                    .HasForeignKey(c => c.TeacherId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(c => c.Department)
                    .WithMany(d => d.Courses)
                    .HasForeignKey(c => c.DepartmentId)
                    .OnDelete(DeleteBehavior.SetNull);
                
                entity.HasOne(c => c.Creator)
                    .WithMany()
                    .HasForeignKey(c => c.CreatedBy)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // StudentCourse konfigürasyonu
            modelBuilder.Entity<StudentCourse>(entity =>
            {
                entity.HasIndex(e => new { e.StudentId, e.CourseId }).IsUnique().HasFilter("[IsActive] = 1");
                
                entity.HasOne(sc => sc.Student)
                    .WithMany(u => u.StudentCourses)
                    .HasForeignKey(sc => sc.StudentId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(sc => sc.Course)
                    .WithMany(c => c.StudentCourses)
                    .HasForeignKey(sc => sc.CourseId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // AttendanceSession konfigürasyonu
            modelBuilder.Entity<AttendanceSession>(entity =>
            {
                entity.HasIndex(e => new { e.SessionCode, e.CourseId }).IsUnique().HasFilter("[IsActive] = 1");
                
                entity.HasOne(ats => ats.Course)
                    .WithMany(c => c.AttendanceSessions)
                    .HasForeignKey(ats => ats.CourseId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ats => ats.Classroom)
                    .WithMany()
                    .HasForeignKey(ats => ats.ClassroomId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ats => ats.Teacher)
                    .WithMany(u => u.AttendanceSessions)
                    .HasForeignKey(ats => ats.TeacherId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // Diğer entity konfigürasyonları...
            // (Kısaltmak için sadece önemli kısımları gösterdim)

            // AttendanceRecord konfigürasyonu
            modelBuilder.Entity<AttendanceRecord>(entity =>
            {
                // Check constraint: koordinatlar geçerli aralıkta
                entity.ToTable(t =>
                {
                    t.HasCheckConstraint("CK_AttendanceRecords_Latitude",
                        "[LocationLatitude] IS NULL OR ([LocationLatitude] >= -90 AND [LocationLatitude] <= 90)");
                    t.HasCheckConstraint("CK_AttendanceRecords_Longitude",
                        "[LocationLongitude] IS NULL OR ([LocationLongitude] >= -180 AND [LocationLongitude] <= 180)");
                });

                entity.HasIndex(e => new { e.SessionId, e.StudentId }).IsUnique();

                entity.HasOne(ar => ar.Session)
                    .WithMany(ats => ats.AttendanceRecords)
                    .HasForeignKey(ar => ar.SessionId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ar => ar.Student)
                    .WithMany(u => u.AttendanceRecords)
                    .HasForeignKey(ar => ar.StudentId)
                    .OnDelete(DeleteBehavior.Restrict);

                // Optimistic concurrency — eş zamanlı QR tarama race condition koruması
                entity.Property(e => e.RowVersion).IsRowVersion();
            });

            // AttendanceAttempt konfigürasyonu
            modelBuilder.Entity<AttendanceAttempt>(entity =>
            {
                entity.HasIndex(e => new { e.SessionId, e.StudentId })
                    .HasDatabaseName("IX_AttendanceAttempt_Session_Student");

                entity.HasIndex(e => e.AttemptTime)
                    .HasDatabaseName("IX_AttendanceAttempt_Time");

                entity.HasOne(aa => aa.Session)
                    .WithMany()
                    .HasForeignKey(aa => aa.SessionId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(aa => aa.Student)
                    .WithMany()
                    .HasForeignKey(aa => aa.StudentId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // Classroom konfigürasyonu
            modelBuilder.Entity<Classroom>(entity =>
            {
                // Check constraint: tolerans pozitif ve makul aralıkta (1-1000 metre)
                entity.ToTable(t => t.HasCheckConstraint(
                    "CK_Classrooms_Tolerance", "[Tolerance] > 0 AND [Tolerance] <= 1000"));

                entity.HasOne(cl => cl.Creator)
                    .WithMany()
                    .HasForeignKey(cl => cl.CreatedBy)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // SystemSetting konfigürasyonu
            modelBuilder.Entity<SystemSetting>(entity =>
            {
                entity.HasIndex(e => e.SettingKey).IsUnique();
                
                entity.HasOne(ss => ss.Updater)
                    .WithMany()
                    .HasForeignKey(ss => ss.UpdatedBy)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // Decimal precision ayarları
            modelBuilder.Entity<Classroom>()
                .Property(e => e.Latitude)
                .HasPrecision(10, 8);
            
            modelBuilder.Entity<Classroom>()
                .Property(e => e.Longitude)
                .HasPrecision(11, 8);
            
            modelBuilder.Entity<AttendanceRecord>()
                .Property(e => e.LocationLatitude)
                .HasPrecision(10, 8);
            
            modelBuilder.Entity<AttendanceRecord>()
                .Property(e => e.LocationLongitude)
                .HasPrecision(11, 8);
            
            modelBuilder.Entity<AttendanceRecord>()
                .Property(e => e.DistanceFromClassroom)
                .HasPrecision(8, 2);

            modelBuilder.Entity<AttendanceAttempt>()
                .Property(e => e.LocationLatitude)
                .HasPrecision(10, 8);
            
            modelBuilder.Entity<AttendanceAttempt>()
                .Property(e => e.LocationLongitude)
                .HasPrecision(11, 8);
            
            modelBuilder.Entity<AttendanceAttempt>()
                .Property(e => e.DistanceFromClassroom)
                .HasPrecision(8, 2);

            // Excuse konfigürasyonu
            modelBuilder.Entity<Excuse>(entity =>
            {
                // Check constraint: Status sadece geçerli enum değerleri (0=Pending, 1=Approved, 2=Rejected)
                entity.ToTable(t => t.HasCheckConstraint(
                    "CK_Excuses_Status", "[Status] IN (0, 1, 2)"));

                entity.HasIndex(e => e.AttendanceRecordId)
                    .IsUnique()
                    .HasDatabaseName("IX_Excuse_AttendanceRecord");

                entity.HasIndex(e => e.Status)
                    .HasDatabaseName("IX_Excuse_Status");

                entity.HasOne(e => e.Student)
                    .WithMany()
                    .HasForeignKey(e => e.StudentId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.AttendanceRecord)
                    .WithOne(ar => ar.Excuse)
                    .HasForeignKey<Excuse>(e => e.AttendanceRecordId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Reviewer)
                    .WithMany()
                    .HasForeignKey(e => e.ReviewedBy)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // ExcuseFile konfigürasyonu — dosya binary DB'de saklanır
            modelBuilder.Entity<ExcuseFile>(entity =>
            {
                entity.HasOne(ef => ef.Excuse)
                    .WithMany(e => e.Files)
                    .HasForeignKey(ef => ef.ExcuseId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.Property(ef => ef.FileContent)
                    .HasColumnType("varbinary(max)")
                    .IsRequired();

                entity.Property(ef => ef.ContentType)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.HasIndex(ef => ef.ExcuseId)
                    .HasDatabaseName("IX_ExcuseFiles_ExcuseId");
            });

            // SessionTemplate configuration
            modelBuilder.Entity<SessionTemplate>(entity =>
            {
                entity.ToTable("SessionTemplates", t =>
                {
                    // Check constraint: başlangıç saati bitiş saatinden önce olmalı
                    t.HasCheckConstraint("CK_SessionTemplates_TimeRange", "[StartTime] < [EndTime]");
                });
                
                entity.HasIndex(e => new { e.CourseId, e.DayOfWeek, e.StartTime })
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_SessionTemplates_Course_Schedule");

                entity.Property(e => e.SessionType)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.HasOne(st => st.Course)
                    .WithMany(c => c.SessionTemplates)
                    .HasForeignKey(st => st.CourseId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(st => st.Classroom)
                    .WithMany()
                    .HasForeignKey(st => st.ClassroomId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(st => st.Creator)
                    .WithMany()
                    .HasForeignKey(st => st.CreatedBy)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // SingleSession configuration
            modelBuilder.Entity<SingleSession>(entity =>
            {
                entity.ToTable("SingleSessions", t =>
                {
                    // Check constraint: başlangıç bitiş tarihinden önce olmalı
                    t.HasCheckConstraint("CK_SingleSessions_DateRange", "[StartDateTime] < [EndDateTime]");
                });
                
                entity.HasIndex(e => new { e.CourseId, e.StartDateTime })
                    .HasDatabaseName("IX_SingleSessions_Course_DateTime");

                entity.Property(e => e.SessionType)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.Property(e => e.Notes)
                    .HasMaxLength(500);

                entity.HasOne(ss => ss.Course)
                    .WithMany(c => c.SingleSessions)
                    .HasForeignKey(ss => ss.CourseId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(ss => ss.Classroom)
                    .WithMany()
                    .HasForeignKey(ss => ss.ClassroomId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ss => ss.Creator)
                    .WithMany()
                    .HasForeignKey(ss => ss.CreatedBy)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // StudentDevice ilişkileri
            modelBuilder.Entity<StudentDevice>(entity =>
            {
                // User ilişkisi (cihazın sahibi olan öğrenci) — Restrict: kullanıcı silinirse cihaz kaydı korunsun
                entity.HasOne(sd => sd.User)
                    .WithMany(u => u.StudentDevices)
                    .HasForeignKey(sd => sd.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                // Deactivator ilişkisi (cihazı deaktive eden admin)
                entity.HasOne(sd => sd.Deactivator)
                    .WithMany()
                    .HasForeignKey(sd => sd.DeactivatedBy)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // DeviceChangeRequest ilişkileri
            modelBuilder.Entity<DeviceChangeRequest>(entity =>
            {
                // Check constraint: Status sadece bilinen değerler
                entity.ToTable(t => t.HasCheckConstraint(
                    "CK_DeviceChangeRequests_Status", "[Status] IN ('Pending','Approved','Rejected')"));

                // User ilişkisi (talebi oluşturan) — Restrict: kullanıcı silinirse talep kaydı korunsun
                entity.HasOne(dcr => dcr.User)
                    .WithMany(u => u.DeviceChangeRequests)
                    .HasForeignKey(dcr => dcr.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                // Processor ilişkisi (admin - işlem yapan)
                entity.HasOne(dcr => dcr.Processor)
                    .WithMany()  // User'da DeviceChangeRequests navigation property yok, WithMany() boş
                    .HasForeignKey(dcr => dcr.ProcessedBy)
                    .OnDelete(DeleteBehavior.Restrict);  // Admin silinse bile kayıt korunsun
            });

            // Semester konfigürasyonu
            modelBuilder.Entity<Semester>(entity =>
            {
                entity.ToTable("Semesters", t =>
                {
                    // Check constraint: başlangıç tarihi bitiş tarihinden önce olmalı
                    t.HasCheckConstraint("CK_Semesters_DateRange", "[StartDate] < [EndDate]");
                    // Sınav tarih aralıkları check constraints
                    t.HasCheckConstraint("CK_Semesters_MidtermRange",
                        "[MidtermStartDate] IS NULL OR [MidtermEndDate] IS NULL OR [MidtermStartDate] < [MidtermEndDate]");
                    t.HasCheckConstraint("CK_Semesters_FinalRange",
                        "[FinalStartDate] IS NULL OR [FinalEndDate] IS NULL OR [FinalStartDate] < [FinalEndDate]");
                    t.HasCheckConstraint("CK_Semesters_MakeupRange",
                        "[MakeupStartDate] IS NULL OR [MakeupEndDate] IS NULL OR [MakeupStartDate] < [MakeupEndDate]");
                });

                entity.HasIndex(e => e.SemesterCode)
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_Semesters_SemesterCode");

                entity.HasIndex(e => e.IsCurrent)
                    .HasDatabaseName("IX_Semesters_IsCurrent");

                entity.Property(e => e.SemesterCode)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.Property(e => e.Name)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(e => e.AcademicYear)
                    .HasMaxLength(9);
            });

            // ExamSession konfigürasyonu
            modelBuilder.Entity<ExamSession>(entity =>
            {
                entity.ToTable("ExamSessions", t =>
                {
                    t.HasCheckConstraint("CK_ExamSessions_DateRange", "[StartDateTime] < [EndDateTime]");
                });

                entity.HasIndex(e => new { e.CourseId, e.SemesterId, e.ExamType })
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_ExamSessions_Course_Semester_Type");

                entity.HasIndex(e => new { e.SemesterId, e.ExamType })
                    .HasDatabaseName("IX_ExamSessions_Semester_Type");

                entity.Property(e => e.ExamType)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.Property(e => e.Notes)
                    .HasMaxLength(500);

                entity.HasOne(es => es.Course)
                    .WithMany(c => c.ExamSessions)
                    .HasForeignKey(es => es.CourseId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(es => es.Classroom)
                    .WithMany()
                    .HasForeignKey(es => es.ClassroomId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(es => es.Semester)
                    .WithMany(s => s.ExamSessions)
                    .HasForeignKey(es => es.SemesterId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(es => es.Teacher)
                    .WithMany()
                    .HasForeignKey(es => es.TeacherId)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(es => es.Creator)
                    .WithMany()
                    .HasForeignKey(es => es.CreatedBy)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // CourseSemester konfigürasyonu (Many-to-Many Junction)
            modelBuilder.Entity<CourseSemester>(entity =>
            {
                entity.ToTable("CourseSemesters");

                entity.HasIndex(e => new { e.CourseId, e.SemesterId })
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_CourseSemesters_Course_Semester");

                entity.HasOne(cs => cs.Course)
                    .WithMany(c => c.CourseSemesters)
                    .HasForeignKey(cs => cs.CourseId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(cs => cs.Semester)
                    .WithMany(s => s.CourseSemesters)
                    .HasForeignKey(cs => cs.SemesterId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // StudentCourse - Semester ilişkisi
            modelBuilder.Entity<StudentCourse>(entity =>
            {
                entity.HasOne(sc => sc.Semester)
                    .WithMany(s => s.StudentCourses)
                    .HasForeignKey(sc => sc.SemesterId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // AttendanceSession - Semester ve ExamSession ilişkisi
            modelBuilder.Entity<AttendanceSession>(entity =>
            {
                entity.HasOne(ats => ats.Semester)
                    .WithMany(s => s.AttendanceSessions)
                    .HasForeignKey(ats => ats.SemesterId)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(ats => ats.ExamSession)
                    .WithMany()
                    .HasForeignKey(ats => ats.ExamSessionId)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.Property(ats => ats.ExamType)
                    .HasMaxLength(20);
            });

            // WebAuthn Credential konfigürasyonu
            modelBuilder.Entity<StudentWebAuthnCredential>(entity =>
            {
                entity.ToTable("WebAuthnCredentials");

                entity.HasIndex(e => e.CredentialId)
                    .IsUnique()
                    .HasDatabaseName("IX_WebAuthnCredentials_CredentialId");

                entity.HasIndex(e => new { e.UserId, e.IsActive })
                    .HasDatabaseName("IX_WebAuthnCredentials_User_Active");

                // Tek cihaz kısıtlaması: Bir kullanıcının yalnızca 1 aktif credential'ı olabilir
                entity.HasIndex(e => e.UserId)
                    .HasFilter("[IsActive] = 1")
                    .IsUnique()
                    .HasDatabaseName("IX_WebAuthnCredentials_UserId_SingleActive");

                entity.Property(e => e.CredentialId)
                    .IsRequired();

                entity.Property(e => e.PublicKey)
                    .IsRequired();

                entity.HasOne(wc => wc.User)
                    .WithMany()
                    .HasForeignKey(wc => wc.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // WebAuthn Challenge konfigürasyonu
            modelBuilder.Entity<WebAuthnChallenge>(entity =>
            {
                entity.ToTable("WebAuthnChallenges");

                entity.HasIndex(e => e.ExpiresAt)
                    .HasDatabaseName("IX_WebAuthnChallenges_ExpiresAt");

                entity.HasIndex(e => new { e.UserId, e.ChallengeType })
                    .HasDatabaseName("IX_WebAuthnChallenges_User_Type");

                entity.Property(e => e.ChallengeJson)
                    .IsRequired();

                entity.HasOne(wc => wc.User)
                    .WithMany()
                    .HasForeignKey(wc => wc.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // ── AŞAMA 1-D: Performans İndeksleri ──────────────────────────────────
            // AttendanceSession — aktif oturum sorgulama
            modelBuilder.Entity<AttendanceSession>(entity =>
            {
                entity.HasIndex(e => new { e.IsActive, e.EndTime })
                    .HasDatabaseName("IX_AttendanceSessions_IsActive_EndTime");
                entity.HasIndex(e => e.StartTime)
                    .HasDatabaseName("IX_AttendanceSessions_StartTime");
            });

            // AuditLog — zaman bazlı sorgular
            modelBuilder.Entity<AuditLog>(entity =>
            {
                entity.HasIndex(e => e.CreatedAt)
                    .HasDatabaseName("IX_AuditLogs_CreatedAt");
                entity.HasIndex(e => new { e.UserId, e.Action })
                    .HasDatabaseName("IX_AuditLogs_UserId_Action");
                entity.HasIndex(e => new { e.EntityType, e.EntityId })
                    .HasDatabaseName("IX_AuditLogs_EntityType_EntityId");
            });

            // User — token validasyonu ve tip filtreleme
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasIndex(e => e.TokenVersion)
                    .HasDatabaseName("IX_Users_TokenVersion");
                entity.HasIndex(e => new { e.UserType, e.IsActive })
                    .HasDatabaseName("IX_Users_UserType_IsActive");
            });

            // StudentCourse — aktif kayıt filtresi
            modelBuilder.Entity<StudentCourse>(entity =>
            {
                entity.HasIndex(e => e.IsActive)
                    .HasDatabaseName("IX_StudentCourses_IsActive");
            });

            // DeviceChangeRequest — bekleyen istekler sorgusu
            modelBuilder.Entity<DeviceChangeRequest>(entity =>
            {
                entity.HasIndex(e => new { e.UserId, e.Status })
                    .HasDatabaseName("IX_DeviceChangeRequests_UserId_Status");
            });

            // StudentDevice — aktif cihaz sorgusu
            modelBuilder.Entity<StudentDevice>(entity =>
            {
                entity.HasIndex(e => new { e.UserId, e.IsActive })
                    .HasDatabaseName("IX_StudentDevices_UserId_IsActive");
            });
            // ── /AŞAMA 1-D ────────────────────────────────────────────────────────

            // AuditLogArchive konfigürasyonu
            modelBuilder.Entity<AuditLogArchive>(entity =>
            {
                entity.ToTable("AuditLogArchives");
                entity.HasIndex(e => e.CreatedAt).HasDatabaseName("IX_AuditLogArchives_CreatedAt");
                entity.HasIndex(e => e.ArchivedAt).HasDatabaseName("IX_AuditLogArchives_ArchivedAt");
            });

            // Notification konfigürasyonu
            modelBuilder.Entity<Notification>(entity =>
            {
                entity.ToTable("Notifications");

                entity.HasIndex(e => new { e.UserId, e.IsRead, e.CreatedAt })
                    .HasDatabaseName("IX_Notifications_UserId_IsRead_CreatedAt");

                entity.HasIndex(e => e.CreatedAt)
                    .HasDatabaseName("IX_Notifications_CreatedAt");

                entity.HasOne(n => n.User)
                    .WithMany()
                    .HasForeignKey(n => n.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

        }
    }
}