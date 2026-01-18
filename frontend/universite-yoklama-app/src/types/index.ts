// ═══════════════════════════════════════════════════════════════════════════════
// TYPES - Central Type Export Hub
// ═══════════════════════════════════════════════════════════════════════════════
// Bu dosya sadece re-export içerir. Tüm type tanımları domain dosyalarındadır.
// Import: import { User, Course, AttendanceSession } from '@/types';
// ═══════════════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════════════════
// CORE TYPES
// ════════════════════════════════════════════════════════════════════════════════

// User types (Kullanıcı yönetimi) - UserRole burada tanımlı
export * from './user.types';

// Auth types (Kimlik doğrulama) - UserRole, Faculty, Department, DeviceErrorCode hariç
export type {
  User,
  AuthTokens,
  AuthState,
  LoginCredentials,
  LoginResponse,
  RegisterData,
  VerifyEmailData,
  SendCodeResponse,
  ForgotPasswordData,
  ResetPasswordData,
  AuthContextValue,
} from './auth.types';

// API types (Genel API tipleri) - ReportFilter hariç (report.types.ts'de)
export type {
  ApiResponse,
  PaginationParams,
  PaginatedResponse,
  DateRangeFilter,
  AuditLogFilter,
  BulkOperationResult,
  FileUploadResponse,
} from './api.types';

// ════════════════════════════════════════════════════════════════════════════════
// DOMAIN TYPES
// ════════════════════════════════════════════════════════════════════════════════

// Organization (Fakülte, Bölüm, Derslik)
export * from './faculty.types';
export * from './classroom.types';

// Academic (Ders, Program)
export * from './course.types';
export * from './schedule.types';

// Attendance (Yoklama, Mazeret)
export * from './attendance.types';
export * from './excuse.types';

// ════════════════════════════════════════════════════════════════════════════════
// FEATURE TYPES
// ════════════════════════════════════════════════════════════════════════════════

// Dashboard types - SystemStatistics burada tanımlı
export * from './dashboard.types';

// Report types (Raporlama) - ReportFilter burada tanımlı
export * from './report.types';

// Device types (Cihaz yönetimi) - DeviceErrorCode burada tanımlı
export * from './device.types';

// Admin types (Yönetici işlemleri) - SystemStatistics hariç (dashboard.types.ts'de tanımlı)
export type {
  PromoteToAdminDto,
  DemoteToTeacherDto,
  PromoteToSuperAdminDto,
  DemoteToAdminDto,
  RoleChangeResult,
  UserManagementDetail,
  FacultyTeacher,
  FacultyAdmin,
  FacultyAttendanceOverview,
  DepartmentAttendanceSummary,
  FacultyCourseAttendance,
  UniversityAttendanceOverview,
  FacultyAttendanceSummary,
  UserRoleDistribution,
  AbsenceRiskLevel,
  StudentAbsenceLimit,
  CourseAbsenceLimits,
  AtRiskStudent,
  SuperAdminListItem,
} from './admin.types';

// ════════════════════════════════════════════════════════════════════════════════
// LEGACY TYPE ALIASES (Geriye uyumluluk için)
// ════════════════════════════════════════════════════════════════════════════════

// UserType artık UserRole olarak kullanılmalı - eski kodlar için alias
export type { UserRole as UserType } from './user.types';
