import { z } from 'zod';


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



export const loginSchema = z.object({
  email: emailValidator,
  password: simplePasswordValidator,
  rememberMe: z.boolean().default(false),
});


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


export const verifyEmailSchema = z.object({
  email: emailValidator,
  verificationCode: verificationCodeValidator,
});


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


export const resetPasswordSchema = z.object({
  email: emailValidator,
  verificationCode: verificationCodeValidator,
  newPassword: passwordValidator,
  confirmPassword: z.string().min(1, 'Şifre tekrarı gereklidir'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});



export const deactivateDeviceSchema = z.object({
  reason: z
    .string()
    .min(10, 'Deaktivasyon sebebi en az 10 karakter olmalıdır')
    .max(500, 'Deaktivasyon sebebi en fazla 500 karakter olabilir'),
});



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


export const submitAttendanceSchema = z.object({
  qrCodeData: z.string().min(1, 'QR kod verisi gereklidir'),
  locationLatitude: latitudeValidator,
  locationLongitude: longitudeValidator,
});


export const markAttendanceSchema = z.object({
  sessionId: z.number().positive('Oturum seçimi gereklidir'),
  studentId: z.number().positive('Öğrenci seçimi gereklidir'),
  latitude: latitudeValidator.optional(),
  longitude: longitudeValidator.optional(),
});


export const attendanceSubmitWithCodeSchema = z.object({
  sessionId: z.number().positive('Oturum seçimi gereklidir'),
  sessionCode: z.string().min(1, 'Oturum kodu gereklidir'),
  latitude: latitudeValidator.optional(),
  longitude: longitudeValidator.optional(),
});


export const finalizeSessionSchema = z.object({
  sessionId: z.number().positive('Oturum seçimi gereklidir'),
  teacherId: z.number().positive('Öğretmen ID gereklidir'),
});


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


export const updateCourseSchema = createCourseSchema;


export const bulkAssignStudentsSchema = z.object({
  courseId: z.number().positive('Ders seçimi gereklidir'),
  studentIds: z
    .array(z.number().positive())
    .min(1, 'En az bir öğrenci seçilmelidir'),
});



export const submitExcuseSchema = z.object({
  attendanceRecordId: z.number({
    message: 'Yoklama kaydı seçimi gereklidir',
  }).positive('Yoklama kaydı seçimi gereklidir'),
  reason: z
    .string()
    .max(2000, 'Mazeret açıklaması en fazla 2000 karakter olabilir')
    .optional(),
  fileIds: z.array(z.number()).optional(),
}).refine(
  (data) => (data.reason && data.reason.length >= 10) || (data.fileIds && data.fileIds.length > 0),
  {
    message: 'Mazeret açıklaması (en az 10 karakter) veya en az bir belge gereklidir',
    path: ['reason'],
  }
);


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


export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  isActive: z.boolean().optional(),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
});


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


export const assignDeanSchema = z.object({
  superAdminId: z.number({
    message: 'Dekan seçimi zorunludur',
  }).gte(1, 'Dekan seçimi zorunludur'),
});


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


export const promoteTeacherSchema = z.object({
  departmentId: z.number({
    message: 'Bölüm seçimi zorunludur',
  }).gte(1, 'Bölüm seçimi zorunludur'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});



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



export const promoteToAdminSchema = z.object({
  teacherId: z.number().positive('Öğretmen seçimi gereklidir'),
  departmentId: z.number().positive('Bölüm seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});


export const demoteToTeacherSchema = z.object({
  adminId: z.number().positive('Admin seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});


export const promoteToSuperAdminSchema = z.object({
  adminId: z.number().positive('Admin seçimi gereklidir'),
  facultyId: z.number().positive('Fakülte seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});


export const demoteToAdminSchema = z.object({
  superAdminId: z.number().positive('SuperAdmin seçimi gereklidir'),
  departmentId: z.number().positive('Bölüm seçimi gereklidir'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});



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



export const searchSchema = z.object({
  query: z.string().min(2, 'En az 2 karakter giriniz').max(100),
});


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


export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type VerifyEmailFormData = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export type StartAttendanceFormData = z.infer<typeof startAttendanceSchema>;
export type SubmitAttendanceFormData = z.infer<typeof submitAttendanceSchema>;
export type MarkAttendanceFormData = z.infer<typeof markAttendanceSchema>;
export type AttendanceSubmitWithCodeFormData = z.infer<typeof attendanceSubmitWithCodeSchema>;
export type FinalizeSessionFormData = z.infer<typeof finalizeSessionSchema>;
export type ExtendedStartSessionFormData = z.infer<typeof extendedStartSessionSchema>;

export type SessionTemplateFormData = z.infer<typeof sessionTemplateSchema>;
export type AbsenceLimitsFormData = z.infer<typeof absenceLimitsSchema>;
export type CreateCourseFormData = z.infer<typeof createCourseSchema>;

export type SubmitExcuseFormData = z.infer<typeof submitExcuseSchema>;
export type ReviewExcuseFormData = z.infer<typeof reviewExcuseSchema>;

export type ClassroomFormData = z.infer<typeof classroomSchema>;

export type CreateUserFormData = z.infer<typeof createUserSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export type CreateFacultyFormData = z.infer<typeof createFacultySchema>;
export type UpdateFacultyFormData = z.infer<typeof updateFacultySchema>;
export type AssignDeanFormData = z.infer<typeof assignDeanSchema>;
export type CreateDepartmentFormData = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentFormData = z.infer<typeof updateDepartmentSchema>;
export type PromoteTeacherFormData = z.infer<typeof promoteTeacherSchema>;

export type CreateStudentFormData = z.infer<typeof createStudentSchema>;
export type UpdateStudentFormData = z.infer<typeof updateStudentSchema>;

export type CreateTeacherFormData = z.infer<typeof createTeacherSchema>;
export type UpdateTeacherFormData = z.infer<typeof updateTeacherSchema>;

export type PromoteToAdminFormData = z.infer<typeof promoteToAdminSchema>;
export type DemoteToTeacherFormData = z.infer<typeof demoteToTeacherSchema>;
export type PromoteToSuperAdminFormData = z.infer<typeof promoteToSuperAdminSchema>;
export type DemoteToAdminFormData = z.infer<typeof demoteToAdminSchema>;

export type CreateSingleSessionFormData = z.infer<typeof createSingleSessionSchema>;
export type ScheduleSessionTemplateFormData = z.infer<typeof scheduleSessionTemplateSchema>;
export type SingleSessionFormData = z.infer<typeof singleSessionSchema>;

export type SearchFormData = z.infer<typeof searchSchema>;
export type DateRangeFormData = z.infer<typeof dateRangeSchema>;
export type AuditLogFilterFormData = z.infer<typeof auditLogFilterSchema>;

