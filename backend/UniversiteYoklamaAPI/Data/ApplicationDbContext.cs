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
        public DbSet<SessionTemplate> SessionTemplates { get; set; } = null!;
        public DbSet<SingleSession> SingleSessions { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            
            // User konfigürasyonu - GÜNCELLENDİ
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasIndex(e => e.Email).IsUnique();
                entity.Property(e => e.UserType).HasConversion<string>();
                
                // Faculty ve Department ilişkileri
                entity.HasOne(u => u.Faculty)
                    .WithMany() // Bir fakültenin birden fazla kullanıcısı olabilir (ilişkinin ters tarafı tanımlanmadı)
                    .HasForeignKey(u => u.FacultyId)
                    .OnDelete(DeleteBehavior.SetNull); // Fakülte silinirse kullanıcıların FacultyId'si null olsun
                    
                entity.HasOne(u => u.Department)
                    .WithMany(d => d.Users) // Bir bölümün birden fazla kullanıcısı olabilir
                    .HasForeignKey(u => u.DepartmentId)
                    .OnDelete(DeleteBehavior.SetNull); // Bölüm silinirse kullanıcıların DepartmentId'si null olsun
            });

            // Faculty konfigürasyonu - YENİ EKLENDİ
            modelBuilder.Entity<Faculty>(entity =>
            {
                entity.HasIndex(e => e.Name).IsUnique();
                entity.HasIndex(e => e.Code).IsUnique();
            });

            // Department konfigürasyonu - GÜNCELLENDİ
            modelBuilder.Entity<Department>(entity =>
            {
                entity.HasIndex(e => new { e.FacultyId, e.Name }).IsUnique();
                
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
                    Name = "İşletme ve Yönetim Bilimleri Fakültesi",
                    Code = "İYBF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 3,
                    Name = "Sanat, Tasarım ve Mimarlık Fakültesi",
                    Code = "STMF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 4,
                    Name = "Ziraat Fakültesi",
                    Code = "ZF",
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 5,
                    Name = "Tıp Fakültesi",
                    Code = "TF",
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
                    Name = "Yazılım Mühendisliği",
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
                    Name = "Endüstri Mühendisliği",
                    Code = "EM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 5,
                    Name = "Makine Mühendisliği",
                    Code = "MM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 6,
                    Name = "İnşaat Mühendisliği",
                    Code = "İM",
                    FacultyId = 1, // Eklendi
                    IsActive = true,
                    CreatedDate = new DateTime(2024, 1, 1)
                },
                new
                {
                    Id = 7,
                    Name = "Mekatronik Mühendisliği",
                    Code = "MEM",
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
                entity.HasOne(c => c.Teacher)
                    .WithMany(u => u.TeacherCourses)
                    .HasForeignKey(c => c.TeacherId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(c => c.Classroom)
                    .WithMany(cl => cl.Courses)
                    .HasForeignKey(c => c.ClassroomId)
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
                entity.HasIndex(e => new { e.StudentId, e.CourseId }).IsUnique();
                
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
                entity.HasIndex(e => new { e.SessionCode, e.CourseId }).IsUnique();
                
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
                entity.HasIndex(e => new { e.SessionId, e.StudentId }).IsUnique();
                
                entity.HasOne(ar => ar.Session)
                    .WithMany(ats => ats.AttendanceRecords)
                    .HasForeignKey(ar => ar.SessionId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ar => ar.Student)
                    .WithMany(u => u.AttendanceRecords)
                    .HasForeignKey(ar => ar.StudentId)
                    .OnDelete(DeleteBehavior.Restrict);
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
                    .WithMany()
                    .HasForeignKey(e => e.AttendanceRecordId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Reviewer)
                    .WithMany()
                    .HasForeignKey(e => e.ReviewedBy)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // SessionTemplate configuration
            modelBuilder.Entity<SessionTemplate>(entity =>
            {
                entity.ToTable("SessionTemplates");
                
                entity.HasIndex(e => new { e.CourseId, e.DayOfWeek, e.StartTime })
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
                entity.ToTable("SingleSessions");
                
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

            // Partial methodu çağır (eğer varsa, genellikle OnModelCreatingPartial)
            // OnModelCreatingPartial(modelBuilder); // Eğer böyle bir metodunuz varsa
        }
    }
}
