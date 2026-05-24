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
        public DbSet<BackupCode> BackupCodes { get; set; } = null!;
        public DbSet<PushDevice> PushDevices { get; set; } = null!;
        public DbSet<DeviceChangeRequest> DeviceChangeRequests { get; set; } = null!;
        public DbSet<DeviceChangeRequestFile> DeviceChangeRequestFiles { get; set; } = null!;
        public DbSet<AuditLog> AuditLogs { get; set; } = null!;
        public DbSet<Semester> Semesters { get; set; } = null!;
        public DbSet<StudentWebAuthnCredential> WebAuthnCredentials { get; set; } = null!;
        public DbSet<WebAuthnChallenge> WebAuthnChallenges { get; set; } = null!;
        public DbSet<Notification> Notifications { get; set; } = null!;
        // Phase 8: RASP threat audit
        public DbSet<ThreatEvent> ThreatEvents { get; set; } = null!;
        public DbSet<RefreshToken> RefreshTokens { get; set; } = null!;
        public DbSet<AuditLogArchive> AuditLogArchives { get; set; } = null!;
        public DbSet<ExamSession> ExamSessions { get; set; } = null!;
        public DbSet<ThreatEventArchive> ThreatEventsArchive { get; set; } = null!;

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

                entity.Property(f => f.Type)
                    .HasConversion<int>()
                    .HasDefaultValue(AcademicUnitType.Fakulte);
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

            // Faculty seed data — Malatya Turgut Özal Üniversitesi (17 birim: 6 Fakülte + 2 Yüksekokul + 9 MYO)
            var seedDate = new DateTime(2024, 1, 1);
            modelBuilder.Entity<Faculty>().HasData(
                // Fakülteler
                new { Id = 1,  Name = "Mühendislik ve Doğa Bilimleri Fakültesi",                Code = "MDF",     IsActive = true, Type = AcademicUnitType.Fakulte,           CreatedDate = seedDate },
                new { Id = 2,  Name = "Sağlık Bilimleri Fakültesi",                              Code = "SBF",     IsActive = true, Type = AcademicUnitType.Fakulte,           CreatedDate = seedDate },
                new { Id = 3,  Name = "Sanat, Tasarım ve Mimarlık Fakültesi",                    Code = "STMF",    IsActive = true, Type = AcademicUnitType.Fakulte,           CreatedDate = seedDate },
                new { Id = 4,  Name = "Sosyal ve Beşeri Bilimler Fakültesi",                     Code = "SBBF",    IsActive = true, Type = AcademicUnitType.Fakulte,           CreatedDate = seedDate },
                new { Id = 5,  Name = "Tıp Fakültesi",                                            Code = "TF",      IsActive = true, Type = AcademicUnitType.Fakulte,           CreatedDate = seedDate },
                new { Id = 6,  Name = "Ziraat Fakültesi",                                         Code = "ZF",      IsActive = true, Type = AcademicUnitType.Fakulte,           CreatedDate = seedDate },
                // Yüksekokullar
                new { Id = 7,  Name = "Yabancı Diller Yüksekokulu",                              Code = "YDYO",    IsActive = true, Type = AcademicUnitType.Yuksekokul,        CreatedDate = seedDate },
                new { Id = 8,  Name = "Sivil Havacılık Yüksekokulu",                             Code = "SHYO",    IsActive = true, Type = AcademicUnitType.Yuksekokul,        CreatedDate = seedDate },
                // Meslek Yüksekokulları
                new { Id = 9,  Name = "Akçadağ Meslek Yüksekokulu",                              Code = "AKCMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 10, Name = "Arapgir Meslek Yüksekokulu",                              Code = "ARPMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 11, Name = "Battalgazi Meslek Yüksekokulu",                           Code = "BTGMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 12, Name = "Darende Bekir Ilıcak Meslek Yüksekokulu",                 Code = "DBIMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 13, Name = "Doğanşehir Vahap Küçük Meslek Yüksekokulu",               Code = "DVKMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 14, Name = "Hekimhan Mehmet Emin Sungur Meslek Yüksekokulu",          Code = "HMSMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 15, Name = "Kale Turizm ve Otel İşletmeciliği Meslek Yüksekokulu",    Code = "KTOMYO",  IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 16, Name = "Sağlık Hizmetleri Meslek Yüksekokulu",                    Code = "SHMYO",   IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate },
                new { Id = 17, Name = "Yeşilyurt Meslek Yüksekokulu",                            Code = "YYMYO",   IsActive = true, Type = AcademicUnitType.MeslekYuksekokulu, CreatedDate = seedDate }
            );

            // Department seed data — 96 bölüm/program
            modelBuilder.Entity<Department>().HasData(
                // FacultyId=1 — Mühendislik ve Doğa Bilimleri Fakültesi (6 bölüm)
                new { Id = 1,  Name = "Bilgisayar Mühendisliği",                Code = "BMÜH", FacultyId = 1, IsActive = true, CreatedDate = seedDate },
                new { Id = 2,  Name = "Biyomühendislik",                        Code = "BYM",  FacultyId = 1, IsActive = true, CreatedDate = seedDate },
                new { Id = 3,  Name = "Elektrik Elektronik Mühendisliği",       Code = "EEM",  FacultyId = 1, IsActive = true, CreatedDate = seedDate },
                new { Id = 4,  Name = "İnşaat Mühendisliği",                    Code = "INM",  FacultyId = 1, IsActive = true, CreatedDate = seedDate },
                new { Id = 5,  Name = "Mühendislik Temel Bilimleri",            Code = "MTB",  FacultyId = 1, IsActive = true, CreatedDate = seedDate },
                new { Id = 6,  Name = "Yazılım Mühendisliği",                   Code = "YZM",  FacultyId = 1, IsActive = true, CreatedDate = seedDate },

                // FacultyId=2 — Sağlık Bilimleri Fakültesi (7 bölüm)
                new { Id = 7,  Name = "Acil Yardım ve Afet Yönetimi",           Code = "AYAY", FacultyId = 2, IsActive = true, CreatedDate = seedDate },
                new { Id = 8,  Name = "Beslenme ve Diyetetik",                  Code = "BSD",  FacultyId = 2, IsActive = true, CreatedDate = seedDate },
                new { Id = 9,  Name = "Ebelik",                                  Code = "EBE",  FacultyId = 2, IsActive = true, CreatedDate = seedDate },
                new { Id = 10, Name = "Egzersiz ve Spor Bilimleri",              Code = "ESB",  FacultyId = 2, IsActive = true, CreatedDate = seedDate },
                new { Id = 11, Name = "Gerontoloji",                             Code = "GER",  FacultyId = 2, IsActive = true, CreatedDate = seedDate },
                new { Id = 12, Name = "Hemşirelik",                              Code = "HEM",  FacultyId = 2, IsActive = true, CreatedDate = seedDate },
                new { Id = 13, Name = "Sosyal Hizmet",                           Code = "SOH",  FacultyId = 2, IsActive = true, CreatedDate = seedDate },

                // FacultyId=3 — Sanat, Tasarım ve Mimarlık Fakültesi (7 bölüm)
                new { Id = 14, Name = "Görsel İletişim Tasarımı",                Code = "GIT",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },
                new { Id = 15, Name = "Sahne Sanatları",                         Code = "SHS",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },
                new { Id = 16, Name = "Müzik",                                   Code = "MUZ",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },
                new { Id = 17, Name = "Resim",                                   Code = "RES",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },
                new { Id = 18, Name = "Radyo, Televizyon ve Sinema",             Code = "RTS",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },
                new { Id = 19, Name = "İç Mimarlık",                             Code = "ICM",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },
                new { Id = 20, Name = "Endüstriyel Tasarım",                     Code = "ENT",  FacultyId = 3, IsActive = true, CreatedDate = seedDate },

                // FacultyId=4 — Sosyal ve Beşeri Bilimler Fakültesi (13 bölüm)
                new { Id = 21, Name = "İngilizce Mütercim Tercümanlık",          Code = "IMT",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 22, Name = "Kültür Varlıklarını Koruma ve Onarım",    Code = "KVKO", FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 23, Name = "Muhasebe ve Finans Yönetimi",             Code = "MFY",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 24, Name = "Psikoloji",                               Code = "PSI",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 25, Name = "Siyaset Bilimi ve Kamu Yönetimi",         Code = "SBKY", FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 26, Name = "Sosyoloji",                               Code = "SOS",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 27, Name = "Tarih",                                   Code = "TAR",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 28, Name = "Turizm İşletmeciliği",                    Code = "TIS",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 29, Name = "Türk Dili ve Edebiyatı",                  Code = "TDE",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 30, Name = "Uluslararası İşletme Yönetimi",           Code = "UIY",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 31, Name = "Uluslararası Ticaret ve Finansman",       Code = "UTF",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 32, Name = "Yeni Medya ve İletişim",                  Code = "YMI",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },
                new { Id = 33, Name = "Yönetim Bilişim Sistemleri",              Code = "YBS",  FacultyId = 4, IsActive = true, CreatedDate = seedDate },

                // FacultyId=5 — Tıp Fakültesi (3 bölüm)
                new { Id = 34, Name = "Dahili Tıp Bilimleri",                    Code = "DTB",  FacultyId = 5, IsActive = true, CreatedDate = seedDate },
                new { Id = 35, Name = "Cerrahi Tıp Bilimleri",                   Code = "CTB",  FacultyId = 5, IsActive = true, CreatedDate = seedDate },
                new { Id = 36, Name = "Temel Tıp Bilimleri",                     Code = "TTB",  FacultyId = 5, IsActive = true, CreatedDate = seedDate },

                // FacultyId=6 — Ziraat Fakültesi (8 bölüm)
                new { Id = 37, Name = "Bahçe Bitkileri",                         Code = "BB",   FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 38, Name = "Bitki Koruma",                            Code = "BK",   FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 39, Name = "Biyosistem Mühendisliği",                 Code = "BSM",  FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 40, Name = "Su Ürünleri Mühendisliği",                Code = "SUM",  FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 41, Name = "Tarım Ekonomisi",                         Code = "TE",   FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 42, Name = "Tarla Bitkileri",                         Code = "TB",   FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 43, Name = "Toprak Bilimi ve Bitki Besleme",          Code = "TBBB", FacultyId = 6, IsActive = true, CreatedDate = seedDate },
                new { Id = 44, Name = "Zootekni",                                Code = "ZOO",  FacultyId = 6, IsActive = true, CreatedDate = seedDate },

                // FacultyId=7 — Yabancı Diller Yüksekokulu (1 bölüm)
                new { Id = 45, Name = "Yabancı Diller",                          Code = "YD",   FacultyId = 7, IsActive = true, CreatedDate = seedDate },

                // FacultyId=8 — Sivil Havacılık Yüksekokulu (1 bölüm)
                new { Id = 46, Name = "Havacılık Yönetimi",                      Code = "HVY",  FacultyId = 8, IsActive = true, CreatedDate = seedDate },

                // FacultyId=9 — Akçadağ MYO (4 program)
                new { Id = 47, Name = "Bilgisayar Programcılığı",                Code = "AK-BP", FacultyId = 9, IsActive = true, CreatedDate = seedDate },
                new { Id = 48, Name = "Sivil Hava Ulaştırma İşletmeciliği",      Code = "AK-SHU", FacultyId = 9, IsActive = true, CreatedDate = seedDate },
                new { Id = 49, Name = "Laborant ve Veteriner Sağlık",            Code = "AK-LVS", FacultyId = 9, IsActive = true, CreatedDate = seedDate },
                new { Id = 50, Name = "İşletme Yönetimi",                        Code = "AK-IY", FacultyId = 9, IsActive = true, CreatedDate = seedDate },

                // FacultyId=10 — Arapgir MYO (10 program)
                new { Id = 51, Name = "Bilgisayar Programcılığı",                Code = "AR-BP", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 52, Name = "Büro Yönetimi ve Yönetici Asistanlığı",   Code = "AR-BYA", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 53, Name = "Elektrik",                                Code = "AR-EL", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 54, Name = "Mekatronik",                              Code = "AR-MK", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 55, Name = "Bankacılık ve Sigortacılık",              Code = "AR-BS", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 56, Name = "Mimari Restorasyon",                      Code = "AR-MR", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 57, Name = "Muhasebe ve Vergi Uygulamaları",          Code = "AR-MVU", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 58, Name = "İş Makineleri Operatörlüğü",              Code = "AR-IMO", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 59, Name = "Otomotiv Teknolojisi",                    Code = "AR-OT", FacultyId = 10, IsActive = true, CreatedDate = seedDate },
                new { Id = 60, Name = "Seramik ve Cam Tasarımı",                 Code = "AR-SCT", FacultyId = 10, IsActive = true, CreatedDate = seedDate },

                // FacultyId=11 — Battalgazi MYO (8 program)
                new { Id = 61, Name = "Akıllı Sera Teknolojileri",               Code = "BT-AST", FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 62, Name = "Atçılık ve Antrenörlüğü",                 Code = "BT-AT",  FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 63, Name = "Bahçe Tarımı",                            Code = "BT-BT",  FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 64, Name = "Basım ve Yayım Teknolojileri",            Code = "BT-BYT", FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 65, Name = "Dijital Tarım Teknolojileri",             Code = "BT-DTT", FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 66, Name = "Peyzaj ve Süs Bitkileri Yetiştiriciliği", Code = "BT-PSB", FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 67, Name = "Tıbbi ve Aromatik Bitkiler",              Code = "BT-TAB", FacultyId = 11, IsActive = true, CreatedDate = seedDate },
                new { Id = 68, Name = "Yerel Yönetimler",                        Code = "BT-YY",  FacultyId = 11, IsActive = true, CreatedDate = seedDate },

                // FacultyId=12 — Darende Bekir Ilıcak MYO (5 program)
                new { Id = 69, Name = "Gıda Teknolojisi",                        Code = "DR-GT",  FacultyId = 12, IsActive = true, CreatedDate = seedDate },
                new { Id = 70, Name = "İnşaat Teknolojisi",                      Code = "DR-INT", FacultyId = 12, IsActive = true, CreatedDate = seedDate },
                new { Id = 71, Name = "Yeşil ve Ekolojik Bina Teknikerliği",     Code = "DR-YEB", FacultyId = 12, IsActive = true, CreatedDate = seedDate },
                new { Id = 72, Name = "Harita ve Kadastro",                      Code = "DR-HK",  FacultyId = 12, IsActive = true, CreatedDate = seedDate },
                new { Id = 73, Name = "Optisyenlik",                             Code = "DR-OP",  FacultyId = 12, IsActive = true, CreatedDate = seedDate },

                // FacultyId=13 — Doğanşehir Vahap Küçük MYO (4 program)
                new { Id = 74, Name = "Bilgisayar Programcılığı",                Code = "DG-BP",  FacultyId = 13, IsActive = true, CreatedDate = seedDate },
                new { Id = 75, Name = "Çağrı Merkezi Hizmetleri",                Code = "DG-CMH", FacultyId = 13, IsActive = true, CreatedDate = seedDate },
                new { Id = 76, Name = "Dış Ticaret",                             Code = "DG-DT",  FacultyId = 13, IsActive = true, CreatedDate = seedDate },
                new { Id = 77, Name = "Sivil Savunma ve İtfaiyecilik",           Code = "DG-SSI", FacultyId = 13, IsActive = true, CreatedDate = seedDate },

                // FacultyId=14 — Hekimhan Mehmet Emin Sungur MYO (5 program)
                new { Id = 78, Name = "Yapı Denetimi",                           Code = "HK-YD",  FacultyId = 14, IsActive = true, CreatedDate = seedDate },
                new { Id = 79, Name = "Madencilik Teknolojisi",                  Code = "HK-MT",  FacultyId = 14, IsActive = true, CreatedDate = seedDate },
                new { Id = 80, Name = "Sondaj Teknolojisi",                      Code = "HK-ST",  FacultyId = 14, IsActive = true, CreatedDate = seedDate },
                new { Id = 81, Name = "İş Sağlığı ve Güvenliği",                 Code = "HK-ISG", FacultyId = 14, IsActive = true, CreatedDate = seedDate },
                new { Id = 82, Name = "İç Mekan Tasarımı",                       Code = "HK-IMT", FacultyId = 14, IsActive = true, CreatedDate = seedDate },

                // FacultyId=15 — Kale Turizm ve Otel İşletmeciliği MYO (3 program)
                new { Id = 83, Name = "Aşçılık",                                  Code = "KL-AS",  FacultyId = 15, IsActive = true, CreatedDate = seedDate },
                new { Id = 84, Name = "Turizm ve Otel İşletmeciliği",            Code = "KL-TOI", FacultyId = 15, IsActive = true, CreatedDate = seedDate },
                new { Id = 85, Name = "Turist Rehberliği",                       Code = "KL-TR",  FacultyId = 15, IsActive = true, CreatedDate = seedDate },

                // FacultyId=16 — Sağlık Hizmetleri MYO (3 program)
                new { Id = 86, Name = "Çocuk Gelişimi",                          Code = "SH-CG",  FacultyId = 16, IsActive = true, CreatedDate = seedDate },
                new { Id = 87, Name = "Tıbbi Veri İşleme Teknikerliği",          Code = "SH-TVI", FacultyId = 16, IsActive = true, CreatedDate = seedDate },
                new { Id = 88, Name = "Tıbbi Laboratuvar Teknikleri",            Code = "SH-TLT", FacultyId = 16, IsActive = true, CreatedDate = seedDate },

                // FacultyId=17 — Yeşilyurt MYO (8 program)
                new { Id = 89, Name = "Yenilenebilir Enerji Teknikerliği",       Code = "YS-YET", FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 90, Name = "Biyomedikal Cihaz Teknolojisi",           Code = "YS-BCT", FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 91, Name = "İnsansız Hava Aracı Teknolojisi ve Operatörlüğü", Code = "YS-IHA", FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 92, Name = "Endüstriyel Cam ve Seramik",              Code = "YS-ECS", FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 93, Name = "Otomotiv Teknolojisi",                    Code = "YS-OT",  FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 94, Name = "Raylı Sistemler Makine Teknolojisi",      Code = "YS-RSM", FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 95, Name = "Giyim Üretim Teknolojisi",                Code = "YS-GUT", FacultyId = 17, IsActive = true, CreatedDate = seedDate },
                new { Id = 96, Name = "Moda Tasarım",                            Code = "YS-MT",  FacultyId = 17, IsActive = true, CreatedDate = seedDate }
            );

            // Course konfigürasyonu — per-semester scoped
            modelBuilder.Entity<Course>(entity =>
            {
                entity.ToTable("Courses");

                // Aynı kod farklı dönemlerde farklı satır olarak yer alır.
                entity.HasIndex(e => new { e.CourseCode, e.SemesterId })
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_Courses_CourseCode_Semester");

                entity.HasIndex(e => new { e.DepartmentId, e.IsActive })
                    .HasDatabaseName("IX_Courses_Department_Active");

                entity.HasIndex(e => new { e.SemesterId, e.IsActive })
                    .HasDatabaseName("IX_Courses_Semester_Active");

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

                entity.HasOne(c => c.Semester)
                    .WithMany(s => s.Courses)
                    .HasForeignKey(c => c.SemesterId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(c => c.CopiedFromCourse)
                    .WithMany()
                    .HasForeignKey(c => c.CopiedFromCourseId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // StudentCourse konfigürasyonu
            modelBuilder.Entity<StudentCourse>(entity =>
            {
                entity.HasIndex(e => new { e.StudentId, e.CourseId }).IsUnique().HasFilter("[IsActive] = 1");

                entity.HasIndex(e => e.SemesterId).HasDatabaseName("IX_StudentCourses_SemesterId");

                entity.HasIndex(e => new { e.SemesterId, e.IsFailedByAbsence })
                    .HasFilter("[IsFailedByAbsence] = 1")
                    .HasDatabaseName("IX_StudentCourses_Semester_Failed");

                entity.HasIndex(e => new { e.CourseId, e.IsActive })
                    .HasDatabaseName("IX_StudentCourses_CourseId_IsActive");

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

                entity.HasIndex(e => new { e.CourseId, e.StartTime })
                    .HasDatabaseName("IX_AttendanceSessions_CourseId_StartTime");
                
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
                entity.HasIndex(e => e.SessionId).HasDatabaseName("IX_AttendanceRecords_SessionId");
                entity.HasIndex(e => e.StudentId).HasDatabaseName("IX_AttendanceRecords_StudentId");
                entity.HasIndex(e => e.Timestamp).HasDatabaseName("IX_AttendanceRecords_Timestamp");

                entity.HasIndex(e => new { e.StudentId, e.IsPresent })
                    .HasDatabaseName("IX_AttendanceRecords_StudentId_IsPresent");

                entity.HasIndex(e => new { e.SessionId, e.IpAddress })
                    .HasFilter("[IpAddress] IS NOT NULL")
                    .HasDatabaseName("IX_AttendanceRecords_SessionId_IpAddress");

                entity.HasOne(ar => ar.Session)
                    .WithMany(ats => ats.AttendanceRecords)
                    .HasForeignKey(ar => ar.SessionId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ar => ar.Student)
                    .WithMany(u => u.AttendanceRecords)
                    .HasForeignKey(ar => ar.StudentId)
                    .OnDelete(DeleteBehavior.Restrict);

                // Manuel işaretleme denetim izi — kim manuel onayladı?
                entity.Property(e => e.MarkSource)
                    .HasConversion<int>()
                    .HasDefaultValue(AttendanceMarkSource.Qr);

                entity.HasOne(ar => ar.MarkedBy)
                    .WithMany()
                    .HasForeignKey(ar => ar.MarkedByUserId)
                    .OnDelete(DeleteBehavior.SetNull);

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
                entity.Property(e => e.Status)
                    .HasConversion<string>()
                    .HasMaxLength(20);

                entity.ToTable(t => t.HasCheckConstraint(
                    "CK_DeviceChangeRequests_Status",
                    "[Status] IN ('Pending','Approved','Rejected','Expired','Cancelled')"));

                entity.HasOne(dcr => dcr.User)
                    .WithMany(u => u.DeviceChangeRequests)
                    .HasForeignKey(dcr => dcr.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(dcr => dcr.Processor)
                    .WithMany()
                    .HasForeignKey(dcr => dcr.ProcessedBy)
                    .OnDelete(DeleteBehavior.Restrict);

                // T+2.4: Admin queue performance — Pending status filtered timeline
                entity.HasIndex(e => new { e.Status, e.RequestedAt })
                    .HasDatabaseName("IX_DeviceChangeRequests_Status_RequestedAt")
                    .HasFilter("[Status] = 'Pending'");

                // T+2.4: User history timeline (covering)
                entity.HasIndex(e => new { e.UserId, e.RequestedAt })
                    .HasDatabaseName("IX_DeviceChangeRequests_UserId_RequestedAt");
            });

            // BackupCode konfigürasyonu — Google MFA pattern (8 kod / kullanıcı)
            modelBuilder.Entity<BackupCode>(entity =>
            {
                entity.HasOne(bc => bc.User)
                    .WithMany()
                    .HasForeignKey(bc => bc.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                // Hızlı lookup: aktif (UsedAt=null) kodlar için filtered index
                entity.HasIndex(bc => new { bc.UserId, bc.UsedAt })
                    .HasDatabaseName("IX_BackupCodes_UserId_UsedAt");
            });

            // PushDevice konfigürasyonu — FCM/APNs token kayıtları (cross-device prompt için)
            modelBuilder.Entity<PushDevice>(entity =>
            {
                entity.HasOne(p => p.User)
                    .WithMany()
                    .HasForeignKey(p => p.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                // Aktif token'larda hızlı lookup
                entity.HasIndex(p => new { p.UserId, p.IsActive })
                    .HasDatabaseName("IX_PushDevices_UserId_IsActive");

                // Token uniqueness (aynı token farklı user'a kayıt olursa eski'yi pasifleştir — manuel)
                entity.HasIndex(p => p.Token)
                    .HasDatabaseName("IX_PushDevices_Token");
            });

            // DeviceChangeRequestFile konfigürasyonu — dosya binary DB'de saklanır (mazeret pattern)
            modelBuilder.Entity<DeviceChangeRequestFile>(entity =>
            {
                entity.HasOne(f => f.DeviceChangeRequest)
                    .WithMany(r => r.Files)
                    .HasForeignKey(f => f.DeviceChangeRequestId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.Property(f => f.FileContent)
                    .HasColumnType("varbinary(max)")
                    .IsRequired();

                entity.Property(f => f.ContentType)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(f => f.OriginalFileName)
                    .HasMaxLength(255)
                    .IsRequired();

                entity.HasIndex(f => f.DeviceChangeRequestId)
                    .HasDatabaseName("IX_DeviceChangeRequestFiles_RequestId");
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

                    // Faz 2 D1 yeni check constraints (yoklama-odaklı)
                    t.HasCheckConstraint("CK_Semesters_TeachingWeeks",
                        "[TeachingWeeks] BETWEEN 5 AND 20");
                    t.HasCheckConstraint("CK_Semesters_ThresholdTheory",
                        "[AttendanceThresholdTheory] BETWEEN 50 AND 100");
                    t.HasCheckConstraint("CK_Semesters_ThresholdPractice",
                        "[AttendanceThresholdPractice] BETWEEN 50 AND 100");
                    t.HasCheckConstraint("CK_Semesters_NoDeletedCurrent",
                        "NOT ([IsCurrent] = 1 AND [IsActive] = 0)");
                    t.HasCheckConstraint("CK_Semesters_SemesterBreakRange",
                        "[SemesterBreakStart] IS NULL OR [SemesterBreakEnd] IS NULL OR [SemesterBreakStart] < [SemesterBreakEnd]");
                    t.HasCheckConstraint("CK_Semesters_DurationCap",
                        "DATEDIFF(DAY, [StartDate], [EndDate]) BETWEEN 28 AND 366");
                });

                // Department-scoped unique: aynı bölüm içinde aynı SemesterCode tekrarlanamaz
                entity.HasIndex(e => new { e.DepartmentId, e.SemesterCode })
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_Semesters_Department_SemesterCode");

                // Department başına yalnızca bir aktif (IsCurrent=1) dönem
                entity.HasIndex(e => new { e.DepartmentId, e.IsCurrent })
                    .IsUnique()
                    .HasFilter("[IsCurrent] = 1 AND [IsActive] = 1")
                    .HasDatabaseName("IX_Semesters_Department_IsCurrent");

                // Faz 2 D2: yoklama dashboard query'leri için yeni index'ler
                entity.HasIndex(e => new { e.AcademicYear, e.Term })
                    .HasDatabaseName("IX_Semesters_AcademicYear_Term");
                entity.HasIndex(e => new { e.DepartmentId, e.Status })
                    .HasDatabaseName("IX_Semesters_DepartmentId_Status");
                entity.HasIndex(e => new { e.StartDate, e.EndDate })
                    .HasDatabaseName("IX_Semesters_StartDate_EndDate");

                // Department FK — Restrict: bölüm silinmeden döneme bağlı kayıtlar varsa engelle
                entity.HasOne(s => s.Department)
                    .WithMany()
                    .HasForeignKey(s => s.DepartmentId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.Property(e => e.SemesterCode)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.Property(e => e.Name)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(e => e.AcademicYear)
                    .HasMaxLength(9);

                // Faz 2 D1: yeni alanlar — default values
                entity.Property(e => e.Term).HasDefaultValue(Models.Enums.Term.Fall);
                entity.Property(e => e.Status).HasDefaultValue(Models.Enums.SemesterStatus.Planned);
                entity.Property(e => e.InstructionType).HasDefaultValue(Models.Enums.InstructionType.Regular);
                entity.Property(e => e.TeachingWeeks).HasDefaultValue(14);
                entity.Property(e => e.AttendanceThresholdTheory)
                    .HasColumnType("decimal(5,2)").HasDefaultValue(70m);
                entity.Property(e => e.AttendanceThresholdPractice)
                    .HasColumnType("decimal(5,2)").HasDefaultValue(80m);

                // RowVersion concurrency token (S1 race condition)
                entity.Property(e => e.RowVersion).IsRowVersion();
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

                entity.HasIndex(e => new { e.StartDateTime, e.IsActive })
                    .HasDatabaseName("IX_ExamSessions_StartDateTime_IsActive");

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

                // S4 + C5 fix: ExamSession cascade delete data loss önleme (CRITICAL).
                // Semester silinince ExamSession'lar cascade ile silinemez — önce explicit silinmeli.
                // Controller-side guard zaten var (SemestersController.DeleteSemester), bu FK ek savunma.
                entity.HasOne(es => es.Semester)
                    .WithMany(s => s.ExamSessions)
                    .HasForeignKey(es => es.SemesterId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(es => es.Teacher)
                    .WithMany()
                    .HasForeignKey(es => es.TeacherId)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(es => es.Creator)
                    .WithMany()
                    .HasForeignKey(es => es.CreatedBy)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // StudentCourse - Semester ilişkisi (NOT NULL — Course ile aynı dönem)
            modelBuilder.Entity<StudentCourse>(entity =>
            {
                entity.HasOne(sc => sc.Semester)
                    .WithMany(s => s.StudentCourses)
                    .HasForeignKey(sc => sc.SemesterId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // AttendanceSession - Semester ve ExamSession ilişkisi (NOT NULL) + Auto-refresh
            modelBuilder.Entity<AttendanceSession>(entity =>
            {
                entity.HasOne(ats => ats.Semester)
                    .WithMany(s => s.AttendanceSessions)
                    .HasForeignKey(ats => ats.SemesterId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ats => ats.ExamSession)
                    .WithMany()
                    .HasForeignKey(ats => ats.ExamSessionId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.Property(ats => ats.ExamType)
                    .HasMaxLength(20);

                // Auto-refresh QR — default OFF, öğretmen istediğinde açar
                entity.Property(e => e.AutoRefreshEnabled)
                    .IsRequired()
                    .HasDefaultValue(false);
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

                entity.HasIndex(e => new { e.UserId, e.Platform })
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("IX_WebAuthnCredentials_UserId_Platform_Active");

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

                entity.HasIndex(e => e.BlockGroupId)
                    .HasDatabaseName("IX_AttendanceSessions_BlockGroupId")
                    .HasFilter("[BlockGroupId] IS NOT NULL");

                entity.HasIndex(e => e.BlockOwnerSessionId)
                    .HasDatabaseName("IX_AttendanceSessions_BlockOwnerSessionId")
                    .HasFilter("[BlockOwnerSessionId] IS NOT NULL");

                entity.HasOne<AttendanceSession>()
                    .WithMany()
                    .HasForeignKey(e => e.BlockOwnerSessionId)
                    .OnDelete(DeleteBehavior.NoAction);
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

            // StudentDevice — aktif cihaz sorgusu (platform-aware)
            modelBuilder.Entity<StudentDevice>(entity =>
            {
                entity.HasIndex(e => new { e.UserId, e.Platform, e.IsActive })
                    .HasDatabaseName("IX_StudentDevices_UserId_Platform_IsActive");

                // Platform başına tek aktif cihaz: kullanıcı her platform için
                // (Web / MobileWeb / Mobile) ayrı bir aktif cihaza sahip olabilir.
                entity.HasIndex(e => new { e.UserId, e.Platform })
                    .IsUnique()
                    .HasFilter("[IsActive] = 1")
                    .HasDatabaseName("UX_StudentDevices_UserId_Platform_Active");

                // Aynı fiziksel cihaza (DPoP key) aktif olarak yalnızca bir
                // öğrenci kayıtlı olabilir. Cihaz başka kullanıcıya geçecekse
                // önce eski IsActive=false yapılmalı (DeactivateDeviceAsync).
                entity.HasIndex(e => e.DPoPKeyThumbprint)
                    .IsUnique()
                    .HasFilter("[IsActive] = 1 AND [DPoPKeyThumbprint] IS NOT NULL")
                    .HasDatabaseName("UX_StudentDevices_DPoPKeyThumbprint_Active");
            });
            // ── /AŞAMA 1-D ────────────────────────────────────────────────────────

            // Phase 8: ThreatEvent — fingerprint hash + zaman index'i (24sa 3-strike sorgusu için)
            modelBuilder.Entity<ThreatEvent>(entity =>
            {
                entity.ToTable("ThreatEvents");
                entity.HasIndex(e => new { e.DeviceFingerprintHash, e.CreatedAt })
                    .HasDatabaseName("IX_ThreatEvents_FingerprintHash_CreatedAt");
                entity.HasIndex(e => e.UserId).HasDatabaseName("IX_ThreatEvents_UserId");
                entity.HasOne(e => e.User)
                    .WithMany()
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // AuditLogArchive konfigürasyonu
            modelBuilder.Entity<AuditLogArchive>(entity =>
            {
                entity.ToTable("AuditLogArchives");
                entity.HasIndex(e => e.CreatedAt).HasDatabaseName("IX_AuditLogArchives_CreatedAt");
                entity.HasIndex(e => e.ArchivedAt).HasDatabaseName("IX_AuditLogArchives_ArchivedAt");
            });

            // ThreatEventArchive konfigürasyonu
            modelBuilder.Entity<ThreatEventArchive>(entity =>
            {
                entity.ToTable("ThreatEventsArchive");
                entity.HasIndex(e => e.ArchivedAt).HasDatabaseName("IX_ThreatEventsArchive_ArchivedAt");
                entity.HasIndex(e => e.CreatedAt).HasDatabaseName("IX_ThreatEventsArchive_CreatedAt");
            });

            // Notification konfigürasyonu
            modelBuilder.Entity<Notification>(entity =>
            {
                entity.ToTable("Notifications");

                entity.Property(n => n.Category)
                    .HasConversion<int>()
                    .HasDefaultValue(NotificationCategory.System);

                entity.HasIndex(e => new { e.UserId, e.IsRead, e.CreatedAt })
                    .HasDatabaseName("IX_Notifications_UserId_IsRead_CreatedAt");

                entity.HasIndex(e => e.CreatedAt)
                    .HasDatabaseName("IX_Notifications_CreatedAt");

                entity.HasIndex(e => new { e.UserId, e.Category, e.IsRead, e.CreatedAt })
                    .HasDatabaseName("IX_Notifications_UserId_Category_IsRead_CreatedAt");

                entity.HasIndex(e => new { e.IsDeleted, e.IsRead, e.CreatedAt })
                    .HasDatabaseName("IX_Notifications_IsDeleted_IsRead_CreatedAt");

                entity.HasQueryFilter(n => !n.IsDeleted);

                entity.HasOne(n => n.User)
                    .WithMany()
                    .HasForeignKey(n => n.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<RefreshToken>(entity =>
            {
                entity.ToTable("RefreshTokens");

                entity.HasIndex(e => e.TokenHash)
                    .IsUnique()
                    .HasDatabaseName("IX_RefreshTokens_TokenHash");

                entity.HasIndex(e => new { e.UserId, e.FamilyId })
                    .HasDatabaseName("IX_RefreshTokens_UserId_FamilyId");

                entity.HasIndex(e => e.ExpiresAt)
                    .HasDatabaseName("IX_RefreshTokens_ExpiresAt");

                entity.HasOne(r => r.User)
                    .WithMany()
                    .HasForeignKey(r => r.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<SessionTemplateOverride>(entity =>
            {
                entity.HasIndex(o => new { o.SessionTemplateId, o.OverrideDate })
                    .HasFilter("[IsActive] = 1")
                    .IsUnique()
                    .HasDatabaseName("IX_SessionTemplateOverrides_Unique_Active");
            });

        }
    }
}