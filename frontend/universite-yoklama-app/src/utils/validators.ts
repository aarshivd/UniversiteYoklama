import { z } from 'zod';

// ════════════════════════════════════════════════════════════════════════════
// COMMON VALIDATORS - Ortak Doğrulama Kuralları
// ════════════════════════════════════════════════════════════════════════════

const emailValidator = z
  .string()
  .min(1, 'E-posta adresi gereklidir')
  .email('Geçerli bir e-posta adresi giriniz')
  .max(255, 'E-posta en fazla 255 karakter olabilir');

const passwordValidator = z
  .string()
  .min(6, 'Şifre en az 6 karakter olmalıdır')
  .max(100, 'Şifre en fazla 100 karakter olabilir')
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    'Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir'
  );

const simplePasswordValidator = z
  .string()
  .min(1, 'Şifre gereklidir')
  .min(6, 'Şifre en az 6 karakter olmalıdır');

const verificationCodeValidator = z
  .string()
  .length(6, 'Doğrulama kodu 6 haneli olmalıdır')
  .regex(/^\d{6}$/, 'Doğrulama kodu sadece rakamlardan oluşmalıdır');

const timeValidator = z
  .string()
  .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Geçerli saat formatı: HH:MM');

const latitudeValidator = z
  .number()
  .min(-90, 'Enlem değeri -90 ile 90 arasında olmalıdır')
  .max(90, 'Enlem değeri -90 ile 90 arasında olmalıdır');

const longitudeValidator = z
  .number()
  .min(-180, 'Boylam değeri -180 ile 180 arasında olmalıdır')
  .max(180, 'Boylam değeri -180 ile 180 arasında olmalıdır');

// ════════════════════════════════════════════════════════════════════════════
// AUTH SCHEMAS - Kimlik Doğrulama Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Login Form Schema
 * Backend: LoginWithDeviceDto
 */
export const loginSchema = z.object({
  email: emailValidator,
  password: simplePasswordValidator,
  rememberMe: z.boolean().default(false),
  deviceFingerprint: z.string().optional(),
  deviceName: z.string().max(200, 'Cihaz adı en fazla 200 karakter olabilir').optional(),
});

/**
 * Register Form Schema - Multi-step
 * Backend: SendVerificationCodeDto
 */
export const registerSchema = z.object({
  firstName: z
    .string()
    .min(1, 'Ad gereklidir')
    .max(50, 'Ad en fazla 50 karakter olabilir')
    .regex(/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/, 'Ad sadece harf içermelidir'),
  lastName: z
    .string()
    .min(1, 'Soyad gereklidir')
    .max(50, 'Soyad en fazla 50 karakter olabilir')
    .regex(/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/, 'Soyad sadece harf içermelidir'),
  email: emailValidator,
  password: passwordValidator,
  confirmPassword: z.string().min(1, 'Şifre tekrarı gereklidir'),
  userType: z.enum(['Student', 'Teacher'], {
    message: 'Kullanıcı tipi seçiniz',
  }),
  studentNumber: z
    .string()
    .max(20, 'Öğrenci numarası en fazla 20 karakter olabilir')
    .optional(),
  facultyId: z.number({
    message: 'Fakülte seçimi gereklidir',
  }).positive('Fakülte seçimi gereklidir'),
  departmentId: z.number({
    message: 'Bölüm seçimi gereklidir',
  }).positive('Bölüm seçimi gereklidir'),
  acceptTerms: z.boolean().refine((val) => val === true, {
    message: 'Kullanım şartlarını kabul etmelisiniz',
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
}).refine(
  (data) => {
    if (data.userType === 'Student') {
      return data.studentNumber && data.studentNumber.length > 0;
    }
    return true;
  },
  {
    message: 'Öğrenci numarası zorunludur',
    path: ['studentNumber'],
  }
);

/**
 * Email Verification Schema
 * Backend: VerifyEmailAndRegisterDto
 */
export const verifyEmailSchema = z.object({
  email: emailValidator,
  verificationCode: verificationCodeValidator,
});

/**
 * Forgot Password Request Schema
 * Backend: ForgotPasswordRequestDto
 */
export const forgotPasswordSchema = z.object({
  email: emailValidator,
  userType: z.enum(['Student', 'Teacher', 'Admin', 'SuperAdmin', 'AlfaAdmin'], {
    message: 'Kullanıcı tipi seçiniz',
  }),
  studentNumber: z.string().optional(),
}).refine(
  (data) => {
    if (data.userType === 'Student') {
      return data.studentNumber && data.studentNumber.length > 0;
    }
    return true;
  },
  {
    message: 'Öğrenci numarası zorunludur',
    path: ['studentNumber'],
  }
);

/**
 * Reset Password Schema
 * Backend: SetNewPasswordDto
 */
export const resetPasswordSchema = z.object({
  email: emailValidator,
  verificationCode: verificationCodeValidator,
  newPassword: passwordValidator,
  confirmPassword: z.string().min(1, 'Şifre tekrarı gereklidir'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});

// ════════════════════════════════════════════════════════════════════════════
// DEVICE SCHEMAS - Cihaz Yönetimi Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Device Binding Schema (İlk cihaz kaydı)
 */
export const deviceBindingSchema = z.object({
  deviceFingerprint: z.string().min(1, 'Cihaz bilgisi gereklidir'),
  deviceName: z
    .string()
    .min(1, 'Cihaz adı gereklidir')
    .max(200, 'Cihaz adı en fazla 200 karakter olabilir'),
  confirmBinding: z.boolean().refine((val) => val === true, {
    message: 'Cihaz bağlamayı onaylamalısınız',
  }),
});

/**
 * Device Change Request Schema
 * Backend: CreateDeviceChangeRequestDto
 */
export const deviceChangeRequestSchema = z.object({
  newDeviceFingerprint: z.string().min(1, 'Yeni cihaz bilgisi gereklidir'),
  newDeviceName: z
    .string()
    .max(200, 'Cihaz adı en fazla 200 karakter olabilir')
    .optional(),
  reason: z
    .string()
    .min(10, 'Değişiklik sebebi en az 10 karakter olmalıdır')
    .max(1000, 'Değişiklik sebebi en fazla 1000 karakter olabilir'),
});

/**
 * Device Change Approval Schema (Admin)
 * Backend: ApproveDeviceChangeDto
 */
export const approveDeviceChangeSchema = z.object({
  adminNotes: z
    .string()
    .max(1000, 'Admin notları en fazla 1000 karakter olabilir')
    .optional(),
});

/**
 * Device Change Rejection Schema (Admin)
 * Backend: RejectDeviceChangeDto
 */
export const rejectDeviceChangeSchema = z.object({
  reason: z
    .string()
    .min(10, 'Red sebebi en az 10 karakter olmalıdır')
    .max(1000, 'Red sebebi en fazla 1000 karakter olabilir'),
  adminNotes: z
    .string()
    .max(1000, 'Admin notları en fazla 1000 karakter olabilir')
    .optional(),
});

/**
 * Deactivate Device Schema (Admin)
 * Backend: DeactivateDeviceDto
 */
export const deactivateDeviceSchema = z.object({
  reason: z
    .string()
    .min(10, 'Deaktivasyon sebebi en az 10 karakter olmalıdır')
    .max(500, 'Deaktivasyon sebebi en fazla 500 karakter olabilir'),
});

// ════════════════════════════════════════════════════════════════════════════
// ATTENDANCE SCHEMAS - Yoklama Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Start Attendance Session Schema (Teacher)
 * Backend: StartSessionDto
 */
export const startAttendanceSchema = z.object({
  courseId: z.number({
    message: 'Ders seçimi gereklidir',
  }).positive('Ders seçimi gereklidir'),
  classroomId: z.number({
    message: 'Derslik seçimi gereklidir',
  }).positive('Derslik seçimi gereklidir'),
  sessionType: z.enum(['Theoretical', 'Practical'], {
    message: 'Oturum türü seçiniz',
  }),
  validityDurationMinutes: z
    .number()
    .min(5, 'Geçerlilik süresi en az 5 dakika olmalıdır')
    .max(120, 'Geçerlilik süresi en fazla 120 dakika olabilir')
    .default(30),
});

/**
 * Submit Attendance Schema (Student - QR Scan)
 * Backend: SubmitAttendanceDto
 */
export const submitAttendanceSchema = z.object({
  qrCodeData: z.string().min(1, 'QR kod verisi gereklidir'),
  locationLatitude: latitudeValidator,
  locationLongitude: longitudeValidator,
});

/**
 * Mark Attendance Schema (Teacher - Manual)
 * Backend: MarkAttendanceDto
 */
export const markAttendanceSchema = z.object({
  sessionId: z.number().positive('Oturum seçimi gereklidir'),
  studentId: z.number().positive('Öğrenci seçimi gereklidir'),
  latitude: latitudeValidator.optional(),
  longitude: longitudeValidator.optional(),
});

/**
 * Attendance Submit With Code Schema (Student)
 * Backend: AttendanceSubmitWithCodeDto
 */
export const attendanceSubmitWithCodeSchema = z.object({
  sessionId: z.number().positive('Oturum seçimi gereklidir'),
  sessionCode: z.string().min(1, 'Oturum kodu gereklidir'),
  latitude: latitudeValidator.optional(),
  longitude: longitudeValidator.optional(),
});

/**
 * Finalize Session Schema (Teacher)
 * Backend: FinalizeSessionDto
 */
export const finalizeSessionSchema = z.object({
  sessionId: z.number().positive('Oturum seçimi gereklidir'),
  teacherId: z.number().positive('Öğretmen ID gereklidir'),
});

/**
 * Extended Start Session Schema (Teacher - with extra options)
 */
export const extendedStartSessionSchema = z.object({
  courseId: z.number({
    message: 'Ders seçimi gereklidir',
  }).positive('Ders seçimi gereklidir'),
  classroomId: z.number({
    message: 'Derslik seçimi gereklidir',
  }).positive('Derslik seçimi gereklidir'),
  sessionType: z.enum(['Theoretical', 'Practical'], {
    message: 'Oturum türü seçiniz',
  }),
  validityDuration: z
    .number()
    .min(5, 'Geçerlilik süresi en az 5 dakika olmalıdır')
    .max(120, 'Geçerlilik süresi en fazla 120 dakika olabilir')
    .default(45),
  qrRefreshInterval: z
    .number()
    .min(30, 'QR yenileme süresi en az 30 saniye olmalıdır')
    .max(300, 'QR yenileme süresi en fazla 300 saniye olabilir')
    .default(60),
  locationRequired: z.boolean().default(true),
  maxDistance: z
    .number()
    .min(10, 'Maksimum mesafe en az 10 metre olmalıdır')
    .max(500, 'Maksimum mesafe en fazla 500 metre olabilir')
    .default(100),
});

// ════════════════════════════════════════════════════════════════════════════
// COURSE SCHEMAS - Ders Yönetimi Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Session Template Schema (Alt form)
 * Backend: CreateSessionTemplateDto
 */
export const sessionTemplateSchema = z.object({
  sessionType: z.enum(['Theoretical', 'Practical'], {
    message: 'Oturum türü seçiniz',
  }),
  dayOfWeek: z
    .number()
    .min(0, 'Gün seçimi gereklidir')
    .max(6, 'Geçersiz gün'),
  classroomId: z.number({
    message: 'Derslik seçimi gereklidir',
  }).positive('Derslik seçimi gereklidir'),
  startTime: timeValidator,
  endTime: timeValidator,
}).refine(
  (data) => {
    const start = data.startTime.split(':').map(Number);
    const end = data.endTime.split(':').map(Number);
    const startMinutes = (start[0] ?? 0) * 60 + (start[1] ?? 0);
    const endMinutes = (end[0] ?? 0) * 60 + (end[1] ?? 0);
    return endMinutes > startMinutes;
  },
  {
    message: 'Bitiş saati başlangıç saatinden sonra olmalıdır',
    path: ['endTime'],
  }
);

/**
 * Absence Limits Schema (Alt form)
 * Backend: AbsenceLimitsDto
 */
export const absenceLimitsSchema = z.object({
  theoreticalAbsenceLimit: z
    .number()
    .min(0, 'Limit 0 veya daha büyük olmalıdır')
    .max(100, 'Limit en fazla 100 olabilir')
    .optional()
    .nullable(),
  practicalAbsenceLimit: z
    .number()
    .min(0, 'Limit 0 veya daha büyük olmalıdır')
    .max(100, 'Limit en fazla 100 olabilir')
    .optional()
    .nullable(),
});

/**
 * Create Course Schema
 * Backend: CreateCourseDto
 */
export const createCourseSchema = z.object({
  courseName: z
    .string()
    .min(1, 'Ders adı gereklidir')
    .max(100, 'Ders adı en fazla 100 karakter olabilir'),
  courseCode: z
    .string()
    .min(1, 'Ders kodu gereklidir')
    .max(20, 'Ders kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9]+$/, 'Ders kodu sadece büyük harf ve rakam içermelidir'),
  teacherId: z.number({
    message: 'Öğretmen seçimi gereklidir',
  }).positive('Öğretmen seçimi gereklidir'),
  sessionTemplates: z
    .array(sessionTemplateSchema)
    .min(1, 'En az bir oturum şablonu eklemelisiniz'),
  absenceLimits: absenceLimitsSchema.optional(),
});

/**
 * Update Course Schema
 * Backend: UpdateCourseDto
 */
export const updateCourseSchema = createCourseSchema;

/**
 * Bulk Assign Students Schema
 * Backend: BulkAssignStudentsDto
 */
export const bulkAssignStudentsSchema = z.object({
  courseId: z.number().positive('Ders seçimi gereklidir'),
  studentIds: z
    .array(z.number().positive())
    .min(1, 'En az bir öğrenci seçilmelidir'),
});

// ════════════════════════════════════════════════════════════════════════════
// EXCUSE SCHEMAS - Mazeret Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Submit Excuse Schema (Student)
 * Backend: CreateExcuseDto
 */
export const submitExcuseSchema = z.object({
  attendanceRecordId: z.number({
    message: 'Yoklama kaydı seçimi gereklidir',
  }).positive('Yoklama kaydı seçimi gereklidir'),
  reason: z
    .string()
    .min(10, 'Mazeret açıklaması en az 10 karakter olmalıdır')
    .max(2000, 'Mazeret açıklaması en fazla 2000 karakter olabilir'),
  filePath: z.string().optional(),
});

/**
 * Review Excuse Schema (Admin/Teacher)
 * Backend: ReviewExcuseDto
 */
export const reviewExcuseSchema = z.object({
  isApproved: z.boolean(),
  adminResponse: z
    .string()
    .max(2000, 'Yanıt en fazla 2000 karakter olabilir')
    .optional(),
}).refine(
  (data) => {
    if (!data.isApproved) {
      return data.adminResponse && data.adminResponse.length >= 10;
    }
    return true;
  },
  {
    message: 'Red durumunda gerekçe en az 10 karakter olmalıdır',
    path: ['adminResponse'],
  }
);

// ════════════════════════════════════════════════════════════════════════════
// CLASSROOM SCHEMAS - Derslik Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Create/Update Classroom Schema
 * Backend: CreateClassroomDto, UpdateClassroomDto
 */
export const classroomSchema = z.object({
  name: z
    .string()
    .min(1, 'Derslik adı gereklidir')
    .max(100, 'Derslik adı en fazla 100 karakter olabilir'),
  buildingName: z
    .string()
    .min(1, 'Bina adı gereklidir')
    .max(100, 'Bina adı en fazla 100 karakter olabilir'),
  latitude: latitudeValidator,
  longitude: longitudeValidator,
  tolerance: z
    .number()
    .min(10, 'Yarıçap en az 10 metre olmalıdır')
    .max(500, 'Yarıçap en fazla 500 metre olabilir')
    .default(50),
  capacity: z
    .number()
    .min(1, 'Kapasite en az 1 olmalıdır')
    .max(1000, 'Kapasite en fazla 1000 olabilir')
    .optional(),
});

// ════════════════════════════════════════════════════════════════════════════
// USER SCHEMAS - Kullanıcı Yönetimi Formları
// ════════════════════════════════════════════════════════════════════════════

/**
 * Create User Schema (Admin)
 */
export const createUserSchema = z.object({
  email: emailValidator,
  password: passwordValidator,
  firstName: z
    .string()
    .min(1, 'Ad gereklidir')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(1, 'Soyad gereklidir')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  userType: z.enum(['Student', 'Teacher', 'Admin'], {
    message: 'Kullanıcı tipi seçiniz',
  }),
  studentNumber: z.string().optional(),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
}).refine(
  (data) => {
    if (data.userType === 'Student') {
      return data.studentNumber && data.studentNumber.length > 0;
    }
    return true;
  },
  {
    message: 'Öğrenci numarası zorunludur',
    path: ['studentNumber'],
  }
);

/**
 * Update User Schema (Admin)
 */
export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  isActive: z.boolean().optional(),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
});

/**
 * Update Profile Schema (Self)
 */
export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .min(1, 'Ad gereklidir')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(1, 'Soyad gereklidir')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
});

/**
 * Change Password Schema
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mevcut şifre gereklidir'),
  newPassword: passwordValidator,
  confirmPassword: z.string().min(1, 'Şifre tekrarı gereklidir'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
}).refine((data) => data.currentPassword !== data.newPassword, {
  message: 'Yeni şifre mevcut şifreden farklı olmalıdır',
  path: ['newPassword'],
});

// ════════════════════════════════════════════════════════════════════════════
// FACULTY & DEPARTMENT SCHEMAS
// ════════════════════════════════════════════════════════════════════════════

/**
 * Create Faculty Schema (AlfaAdmin)
 */
export const createFacultySchema = z.object({
  name: z
    .string()
    .min(3, 'Fakülte adı en az 3 karakter olmalıdır')
    .max(100, 'Fakülte adı en fazla 100 karakter olabilir'),
  code: z
    .string()
    .max(20, 'Fakülte kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9\-_]*$/, 'Sadece büyük harf, rakam, - ve _ kullanılabilir')
    .optional()
    .or(z.literal('')),
});

/**
 * Update Faculty Schema (AlfaAdmin)
 */
export const updateFacultySchema = z.object({
  name: z
    .string()
    .min(3, 'Fakülte adı en az 3 karakter olmalıdır')
    .max(100, 'Fakülte adı en fazla 100 karakter olabilir'),
  code: z
    .string()
    .max(20, 'Fakülte kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9\-_]*$/, 'Sadece büyük harf, rakam, - ve _ kullanılabilir')
    .optional()
    .or(z.literal('')),
});

/**
 * Assign Dean Schema (AlfaAdmin)
 */
export const assignDeanSchema = z.object({
  superAdminId: z.number({
    message: 'Dekan seçimi zorunludur',
  }).gte(1, 'Dekan seçimi zorunludur'),
});

/**
 * Create Department Schema (SuperAdmin)
 */
export const createDepartmentSchema = z.object({
  name: z
    .string()
    .min(3, 'Bölüm adı en az 3 karakter olmalıdır')
    .max(100, 'Bölüm adı en fazla 100 karakter olabilir'),
  code: z
    .string()
    .max(20, 'Bölüm kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9\-_]*$/, 'Sadece büyük harf, rakam, - ve _ kullanılabilir')
    .optional()
    .or(z.literal('')),
  facultyId: z.number({
    message: 'Fakülte seçimi gereklidir',
  }).positive('Fakülte seçimi gereklidir'),
});

/**
 * Update Department Schema (SuperAdmin)
 */
export const updateDepartmentSchema = z.object({
  name: z
    .string()
    .min(3, 'Bölüm adı en az 3 karakter olmalıdır')
    .max(100, 'Bölüm adı en fazla 100 karakter olabilir'),
  code: z
    .string()
    .max(20, 'Bölüm kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9\-_]*$/, 'Sadece büyük harf, rakam, - ve _ kullanılabilir')
    .optional()
    .or(z.literal('')),
  isActive: z.boolean().optional(),
});

/**
 * Promote Teacher Schema (SuperAdmin)
 */
export const promoteTeacherSchema = z.object({
  departmentId: z.number({
    message: 'Bölüm seçimi zorunludur',
  }).gte(1, 'Bölüm seçimi zorunludur'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

// ════════════════════════════════════════════════════════════════════════════
// STUDENT MANAGEMENT SCHEMAS - Öğrenci Yönetimi
// ════════════════════════════════════════════════════════════════════════════

/**
 * Create Student Schema (Admin)
 */
export const createStudentSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta gereklidir')
    .email('Geçerli bir e-posta giriniz'),
  firstName: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(2, 'Soyad en az 2 karakter olmalıdır')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  studentNumber: z
    .string()
    .min(5, 'Öğrenci numarası en az 5 karakter olmalıdır')
    .max(20, 'Öğrenci numarası en fazla 20 karakter olabilir'),
  password: z
    .string()
    .min(6, 'Şifre en az 6 karakter olmalıdır')
    .max(50, 'Şifre en fazla 50 karakter olabilir'),
  confirmPassword: z.string(),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});

/**
 * Update Student Schema (Admin)
 */
export const updateStudentSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta gereklidir')
    .email('Geçerli bir e-posta giriniz'),
  firstName: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(2, 'Soyad en az 2 karakter olmalıdır')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  studentNumber: z
    .string()
    .min(5, 'Öğrenci numarası en az 5 karakter olmalıdır')
    .max(20, 'Öğrenci numarası en fazla 20 karakter olabilir'),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
});

// ════════════════════════════════════════════════════════════════════════════
// TEACHER MANAGEMENT SCHEMAS - Öğretmen Yönetimi
// ════════════════════════════════════════════════════════════════════════════

/**
 * Create Teacher Schema (Admin)
 */
export const createTeacherSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta gereklidir')
    .email('Geçerli bir e-posta giriniz'),
  firstName: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(2, 'Soyad en az 2 karakter olmalıdır')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  password: z
    .string()
    .min(6, 'Şifre en az 6 karakter olmalıdır')
    .max(50, 'Şifre en fazla 50 karakter olabilir'),
  confirmPassword: z.string(),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});

/**
 * Update Teacher Schema (Admin)
 */
export const updateTeacherSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta gereklidir')
    .email('Geçerli bir e-posta giriniz'),
  firstName: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(2, 'Soyad en az 2 karakter olmalıdır')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
});

// ════════════════════════════════════════════════════════════════════════════
// ROLE MANAGEMENT SCHEMAS - Rol Yönetimi
// ════════════════════════════════════════════════════════════════════════════

/**
 * Promote to Admin Schema (SuperAdmin)
 */
export const promoteToAdminSchema = z.object({
  teacherId: z.number().positive('Öğretmen seçimi gereklidir'),
  departmentId: z.number().positive('Bölüm seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

/**
 * Demote to Teacher Schema (SuperAdmin)
 */
export const demoteToTeacherSchema = z.object({
  adminId: z.number().positive('Admin seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

/**
 * Promote to SuperAdmin Schema (AlfaAdmin)
 */
export const promoteToSuperAdminSchema = z.object({
  adminId: z.number().positive('Admin seçimi gereklidir'),
  facultyId: z.number().positive('Fakülte seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

/**
 * Demote to Admin Schema (AlfaAdmin)
 */
export const demoteToAdminSchema = z.object({
  superAdminId: z.number().positive('SuperAdmin seçimi gereklidir'),
  departmentId: z.number().positive('Bölüm seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

// ════════════════════════════════════════════════════════════════════════════
// SINGLE SESSION SCHEMA - Tek Seferlik Oturum
// ════════════════════════════════════════════════════════════════════════════

/**
 * Create Single Session Schema
 */
export const createSingleSessionSchema = z.object({
  courseId: z.number().positive('Ders seçimi gereklidir'),
  classroomId: z.number().positive('Derslik seçimi gereklidir'),
  sessionType: z.enum(['Theoretical', 'Practical'], {
    message: 'Oturum türü seçiniz',
  }),
  date: z.date({
    message: 'Tarih seçimi gereklidir',
  }),
  startTime: timeValidator,
  endTime: timeValidator,
  notes: z.string().max(500, 'Notlar en fazla 500 karakter olabilir').optional(),
}).refine(
  (data) => {
    const start = data.startTime.split(':').map(Number);
    const end = data.endTime.split(':').map(Number);
    const startMinutes = (start[0] ?? 0) * 60 + (start[1] ?? 0);
    const endMinutes = (end[0] ?? 0) * 60 + (end[1] ?? 0);
    return endMinutes > startMinutes;
  },
  {
    message: 'Bitiş saati başlangıç saatinden sonra olmalıdır',
    path: ['endTime'],
  }
);

// ════════════════════════════════════════════════════════════════════════════
// SCHEDULE SCHEMAS - Ders Programı
// ════════════════════════════════════════════════════════════════════════════

/**
 * Schedule Session Template Schema (Admin)
 */
export const scheduleSessionTemplateSchema = z.object({
  courseId: z.number({
    message: 'Ders seçimi gereklidir',
  }).gte(1, 'Ders seçimi gereklidir'),
  classroomId: z.number({
    message: 'Derslik seçimi gereklidir',
  }).gte(1, 'Derslik seçimi gereklidir'),
  dayOfWeek: z
    .number()
    .gte(1, 'Gün seçimi gereklidir')
    .lte(7, 'Geçersiz gün'),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Geçerli saat formatı: HH:MM'),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Geçerli saat formatı: HH:MM'),
  sessionType: z.enum(['Theoretical', 'Practical'], {
    message: 'Oturum türü seçiniz',
  }),
}).refine(
  (data) => {
    const start = data.startTime.split(':').map(Number);
    const end = data.endTime.split(':').map(Number);
    const startMinutes = (start[0] ?? 0) * 60 + (start[1] ?? 0);
    const endMinutes = (end[0] ?? 0) * 60 + (end[1] ?? 0);
    return endMinutes > startMinutes;
  },
  {
    message: 'Bitiş saati başlangıç saatinden sonra olmalıdır',
    path: ['endTime'],
  }
);

/**
 * Single Session Schema (Admin - Tek seferlik oturum)
 */
export const singleSessionSchema = z.object({
  courseId: z.number().gte(1, 'Ders seçimi gereklidir'),
  classroomId: z.number().gte(1, 'Derslik seçimi gereklidir'),
  date: z.string().min(1, 'Tarih seçimi gereklidir'),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Geçerli saat formatı: HH:MM'),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Geçerli saat formatı: HH:MM'),
  sessionType: z.enum(['Theoretical', 'Practical'], {
    message: 'Oturum türü seçiniz',
  }),
  notes: z.string().max(500, 'Notlar en fazla 500 karakter olabilir').optional(),
}).refine(
  (data) => {
    const start = data.startTime.split(':').map(Number);
    const end = data.endTime.split(':').map(Number);
    const startMinutes = (start[0] ?? 0) * 60 + (start[1] ?? 0);
    const endMinutes = (end[0] ?? 0) * 60 + (end[1] ?? 0);
    return endMinutes > startMinutes;
  },
  {
    message: 'Bitiş saati başlangıç saatinden sonra olmalıdır',
    path: ['endTime'],
  }
);

// ════════════════════════════════════════════════════════════════════════════
// SEARCH & FILTER SCHEMAS
// ════════════════════════════════════════════════════════════════════════════

/**
 * Search Schema
 */
export const searchSchema = z.object({
  query: z.string().min(2, 'En az 2 karakter giriniz').max(100),
});

/**
 * Date Range Filter Schema
 */
export const dateRangeSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().optional(),
}).refine(
  (data) => {
    if (data.startDate && data.endDate) {
      return data.endDate >= data.startDate;
    }
    return true;
  },
  {
    message: 'Bitiş tarihi başlangıç tarihinden önce olamaz',
    path: ['endDate'],
  }
);

/**
 * Audit Log Filter Schema
 */
export const auditLogFilterSchema = z.object({
  userId: z.number().optional(),
  departmentId: z.number().optional(),
  facultyId: z.number().optional(),
  action: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  isSuccess: z.boolean().optional(),
  searchTerm: z.string().max(100).optional(),
});

// ════════════════════════════════════════════════════════════════════════════
// TYPE EXPORTS
// ════════════════════════════════════════════════════════════════════════════

// Auth Types
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type VerifyEmailFormData = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

// Device Types
export type DeviceBindingFormData = z.infer<typeof deviceBindingSchema>;
export type DeviceChangeRequestFormData = z.infer<typeof deviceChangeRequestSchema>;

// Attendance Types
export type StartAttendanceFormData = z.infer<typeof startAttendanceSchema>;
export type SubmitAttendanceFormData = z.infer<typeof submitAttendanceSchema>;
export type MarkAttendanceFormData = z.infer<typeof markAttendanceSchema>;
export type AttendanceSubmitWithCodeFormData = z.infer<typeof attendanceSubmitWithCodeSchema>;
export type FinalizeSessionFormData = z.infer<typeof finalizeSessionSchema>;
export type ExtendedStartSessionFormData = z.infer<typeof extendedStartSessionSchema>;

// Course Types
export type SessionTemplateFormData = z.infer<typeof sessionTemplateSchema>;
export type AbsenceLimitsFormData = z.infer<typeof absenceLimitsSchema>;
export type CreateCourseFormData = z.infer<typeof createCourseSchema>;

// Excuse Types
export type SubmitExcuseFormData = z.infer<typeof submitExcuseSchema>;
export type ReviewExcuseFormData = z.infer<typeof reviewExcuseSchema>;

// Classroom Types
export type ClassroomFormData = z.infer<typeof classroomSchema>;

// User Types
export type CreateUserFormData = z.infer<typeof createUserSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// Faculty & Department Types
export type CreateFacultyFormData = z.infer<typeof createFacultySchema>;
export type UpdateFacultyFormData = z.infer<typeof updateFacultySchema>;
export type AssignDeanFormData = z.infer<typeof assignDeanSchema>;
export type CreateDepartmentFormData = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentFormData = z.infer<typeof updateDepartmentSchema>;
export type PromoteTeacherFormData = z.infer<typeof promoteTeacherSchema>;

// Student Management Types
export type CreateStudentFormData = z.infer<typeof createStudentSchema>;
export type UpdateStudentFormData = z.infer<typeof updateStudentSchema>;

// Teacher Management Types
export type CreateTeacherFormData = z.infer<typeof createTeacherSchema>;
export type UpdateTeacherFormData = z.infer<typeof updateTeacherSchema>;

// Role Management Types
export type PromoteToAdminFormData = z.infer<typeof promoteToAdminSchema>;
export type DemoteToTeacherFormData = z.infer<typeof demoteToTeacherSchema>;
export type PromoteToSuperAdminFormData = z.infer<typeof promoteToSuperAdminSchema>;
export type DemoteToAdminFormData = z.infer<typeof demoteToAdminSchema>;

// Session & Schedule Types
export type CreateSingleSessionFormData = z.infer<typeof createSingleSessionSchema>;
export type ScheduleSessionTemplateFormData = z.infer<typeof scheduleSessionTemplateSchema>;
export type SingleSessionFormData = z.infer<typeof singleSessionSchema>;

// Filter Types
export type SearchFormData = z.infer<typeof searchSchema>;
export type DateRangeFormData = z.infer<typeof dateRangeSchema>;
export type AuditLogFilterFormData = z.infer<typeof auditLogFilterSchema>;
