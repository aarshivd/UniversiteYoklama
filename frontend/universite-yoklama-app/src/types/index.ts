// =============================================
// TEMEL KULLANICI TİPLERİ
// =============================================

export type UserType = 'Student' | 'Teacher' | 'Admin';

export interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserType;
  studentNumber?: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
}

// =============================================
// KİMLİK DOĞRULAMA TİPLERİ
// =============================================

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ForgotPasswordData {
  email: string;
  userType: string;
  studentNumber?: string;
}

export interface ResetPasswordData {
  newPassword: string;
  confirmPassword: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  userType: string;
  studentNumber?: string;
  facultyId: number;
  departmentId: number;
}

// =============================================
// FAKÜLTE VE BÖLÜM TİPLERİ
// =============================================

export interface Faculty {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
  createdDate: string;
  departments?: Department[];
  departmentCount?: number;
}

export interface Department {
  id: number;
  name: string;
  code?: string;
  facultyId: number;
  facultyName?: string;
  isActive: boolean;
  createdDate: string;
  courseCount: number;
}

// =============================================
// DERS TİPLERİ
// =============================================

export type CourseType = 'Theoretical' | 'Practical' | 'Both';
export type SessionType = 'Theoretical' | 'Practical';

export interface Course {
  id: number;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  departmentId?: number;
  departmentName?: string;
  dayOfWeek: number;
  dayOfWeekName: string;
  startTime: string;
  endTime: string;
  courseType: CourseType;
  studentCount: number;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  sessionTemplates?: SessionTemplate[];
  singleSessions?: SingleSession[];
  isActive?: boolean;
  createdDate: string;
}

export interface CreateCourseData {
  courseName: string;
  courseCode: string;
  teacherId: number;
  departmentId?: number;
  sessionTemplates: {
    sessionType: SessionType;
    dayOfWeek: number;
    classroomId: number;
    startTime: string;
    endTime: string;
  }[];
  absenceLimits?: {
    theoreticalAbsenceLimit?: number;
    practicalAbsenceLimit?: number;
  };
}

export interface CourseFormData {
  courseName: string;
  courseCode: string;
  teacherId: number;
  departmentId: number;
  courseType: CourseType;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  sessionTemplates: {
    classroomId: number;
    sessionType: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }[];
}

// =============================================
// SINIF TİPLERİ
// =============================================

export interface Classroom {
  id: number;
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
  isActive: boolean;
  createdDate: string;
  createdBy: string;
}

export interface ClassroomFormData {
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
}

// =============================================
// OTURUM TİPLERİ
// =============================================

export interface SessionTemplate {
  id?: number;
  courseId?: number;
  sessionType: SessionType;
  dayOfWeek: number;
  dayOfWeekName?: string;
  startTime: string;
  endTime: string;
  classroomId: number;
  classroomName?: string;
  buildingName?: string;
  isActive?: boolean;
}

export interface SingleSession {
  id?: number;
  courseId?: number;
  sessionType: SessionType;
  startDateTime: string;
  endDateTime: string;
  classroomId: number;
  classroomName?: string;
  buildingName?: string;
  notes?: string;
  isActive?: boolean;
  courseName?: string;
  sessionDate?: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
}

export interface CreateSingleSessionData {
  sessionType: SessionType;
  classroomId: number;
  date: string;
  startTime: string;
  endTime: string;
}

export interface ExpandedSession {
  id: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  classroomName: string;
  buildingName: string;
  sessionType: SessionType;
  date: string;
  startTime: string;
  endTime: string;
  startDateTime: string;
  endDateTime: string;
  isOneTime: boolean;
  templateId?: number;
  notes?: string;
}

// =============================================
// YOKLAMA TİPLERİ
// =============================================

export interface AttendanceSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId?: number;
  classroomName: string;
  buildingName: string;
  teacherId: number;
  teacherName: string;
  sessionCode: string;
  qrCodeData: string;
  startTime: string;
  endTime: string;
  validityDuration: number;
  isActive: boolean;
  attendeeCount: number;
  canStartAttendance: boolean;
  sessionType?: SessionType;
  sessionDate?: string;
  isMakeUp?: boolean;
}

export interface AttendanceRecord {
  id: number;
  sessionId: number;
  studentId: number;
  studentName: string;
  studentNumber: string;
  checkInTime?: string;
  isPresent: boolean;
  isLate: boolean;
  isLocationValid?: boolean;
  distanceFromClassroom?: number;
  ipAddress?: string;
  latitude?: number;
  longitude?: number;
  attemptCount?: number;
  excuse?: {
    id: number;
    reason: string;
    documentPath?: string;
    status: ExcuseStatus;
  };
}

export interface StudentAttendanceDto {
  id: number;
  courseName: string;
  checkinTime: string;
  isValidLocation: boolean;
  distanceFromClassroom: number;
}

export interface StartSessionRequest {
  courseId: number;
  classroomId: number;
  validityDurationMinutes: number;
}

export interface StartSessionFormData {
  courseId: number;
  classroomId: number;
  validityDurationMinutes: number;
}

// =============================================
// MAZERET TİPLERİ
// =============================================

export type ExcuseStatus = 'Pending' | 'Approved' | 'Rejected';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface Excuse {
  id: number;
  studentId: number;
  studentName: string;
  studentNumber: string;
  attendanceRecordId: number;
  sessionDate: string;
  courseName: string;
  courseCode: string;
  reason: string;
  documentPath?: string;
  status: ExcuseStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewerName?: string;
  reviewNote?: string;
  courseId?: number;
  sessionId?: number;
  sessionStartTime?: string;
  sessionEndTime?: string;
  excuseType?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateExcuseDTO {
  studentId: number;
  attendanceRecordId: number;
  reason: string;
  filePath?: string | null;
}

export interface UpdateExcuseStatusDTO {
  excuseId: number;
  status: string;
}

// =============================================
// DOSYA YÜKLEME TİPLERİ
// =============================================

export interface FileUploadResponseDto {
  filePath: string;
  fileName: string;
  fileSize: number;
}

// =============================================
// KONUM TİPLERİ
// =============================================

export interface LocationData {
  latitude: number;
  longitude: number;
}

// =============================================
// API YANIT TİPLERİ
// =============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// =============================================
// TOPLU İŞLEM TİPLERİ
// =============================================

export interface FailedRow {
  row: number;
  studentNumber?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  reason: string;
}

export interface BulkAssignResult {
  totalRows: number;
  assigned: number;
  reactivated: number;
  alreadyAssigned: number;
  created?: number;
  failedRows: FailedRow[];
}

// =============================================
// SAYFALAMA TİPLERİ
// =============================================

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// =============================================
// PROGRAM TİPLERİ
// =============================================

export interface WeeklySchedule {
  [day: number]: {
    courseId: number;
    courseName: string;
    courseCode: string;
    classroomName: string;
    buildingName: string;
    startTime: string;
    endTime: string;
    sessionType: string;
    teacherName?: string;
  }[];
}

export interface ScheduleApiResponse {
  success: boolean;
  message?: string;
  data: ExpandedSession[];
}

// =============================================
// RAPOR TİPLERİ
// =============================================

export type RiskLevel = 'low' | 'medium' | 'high';
export type Trend = 'improving' | 'stable' | 'deteriorating';
export type LocationStatus = 'valid' | 'invalid' | 'unknown';

export interface StudentCourseReport {
  courseId: number;
  courseName: string;
  courseCode: string;
  totalSessions: number;
  attendedSessions: number;
  attendancePercentage: number;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  isAtRisk: boolean;
  riskLevel: RiskLevel;
}

export interface StudentAllCoursesReport {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courses: StudentCourseReport[];
  overallAttendance: number;
  totalAtRiskCourses: number;
}

export interface CourseReport {
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  totalStudents: number;
  totalSessions: number;
  averageAttendance: number;
  atRiskStudents: number;
  attendanceDistribution: {
    excellent: number;
    good: number;
    medium: number;
    poor: number;
  };
}

export interface TeacherCoursesReport {
  teacherId: number;
  teacherName: string;
  courses: CourseReport[];
  overallAverageAttendance: number;
  totalAtRiskStudents: number;
}

export interface AdminDashboardReport {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalSessions: number;
  averageAttendance: number;
  atRiskStudents: number;
  recentActivities: ActivityLog[];
}

export interface ActivityLog {
  id: number;
  userId: number;
  userName: string;
  action: string;
  timestamp: string;
  details?: string;
}

export interface RiskAnalysis {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courseId: number;
  courseName: string;
  totalSessions: number;
  attendedSessions: number;
  attendancePercentage: number;
  absenceLimit: number;
  remainingAbsences: number;
  riskLevel: RiskLevel;
  trend: Trend;
}

export interface CourseRiskAnalysis {
  courseId: number;
  courseName: string;
  courseCode: string;
  totalStudents: number;
  atRiskStudents: number;
  riskStudents: RiskAnalysis[];
  riskDistribution: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface DetailedSessionReport {
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  sessionType: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  attendancePercentage: number;
  attendanceRecords: AttendanceRecordDetail[];
}

export interface AttendanceRecordDetail {
  studentId: number;
  studentName: string;
  studentNumber: string;
  isPresent: boolean;
  checkInTime?: string;
  locationStatus: LocationStatus;
  distance?: number;
  isExcused: boolean;
}

export interface DepartmentReport {
  departmentId: number;
  departmentName: string;
  totalCourses: number;
  totalStudents: number;
  averageAttendance: number;
  atRiskStudents: number;
  courseReports: CourseReport[];
}

// =============================================
// DASHBOARD TİPLERİ
// =============================================

export interface DashboardData {
  statistics?: {
    totalCourses: number;
    totalStudents: number;
    totalSessions: number;
    todaySessions: number;
    averageAttendance: number;
  };
  todaySchedule?: {
    courseId: number;
    courseName: string;
    courseCode: string;
    classroomName: string;
    startTime: string;
    endTime: string;
    sessionType: string;
  }[];
  recentAttendance?: {
    sessionId: number;
    courseName: string;
    sessionDate: string;
    attendeeCount: number;
    totalStudents: number;
  }[];
}

export interface StudentDashboardData {
  statistics: {
    totalCourses: number;
    totalAttendance: number;
    attendanceRate: number;
    upcomingClasses: number;
  };
  todaySchedule: {
    courseId: number;
    courseName: string;
    courseCode: string;
    teacherName: string;
    classroomName: string;
    startTime: string;
    endTime: string;
    sessionType: string;
  }[];
  recentAttendance: {
    courseId: number;
    courseName: string;
    sessionDate: string;
    status: AttendanceStatus;
  }[];
}

export interface Report {
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName?: string;
  studentName?: string;
  studentNumber?: string;
  totalSessions: number;
  attendedSessions: number;
  absenceSessions: number;
  lateSessions: number;
  excusedSessions: number;
  attendanceRate: number;
  sessions?: {
    sessionDate: string;
    sessionType: string;
    status: AttendanceStatus;
  }[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// RE-EXPORTS FROM DOMAIN TYPE FILES
// ═══════════════════════════════════════════════════════════════════════════════

// API types (excluding ReportFilter which is defined in report.types.ts)
export type {
  DateRangeFilter,
  AuditLogFilter,
  BulkOperationResult,
  FileUploadResponse,
} from './api.types';

// Attendance types
export * from './attendance.types';

// Course types
export * from './course.types';

// Dashboard types (excluding SystemStatistics and ActivityLog which already exist)
export type {
  AdminDepartmentStatistics,
  DepartmentStats,
  AdminDepartmentDashboard,
  TodaySession,
  PendingExcuse,
  AttendanceStats,
  TeacherDashboard,
  TodayTeacherSchedule,
  StudentDashboard,
  TodayStudentSchedule,
  RecentSession,
  TopPerformingCourse,
  LowPerformingCourse,
  RiskStatistics,
  ActiveSession,
  DailyStat,
  MonthlyStat,
  AdminDashboard,
} from './dashboard.types';

// Device types
export * from './device.types';

// Excuse types
export * from './excuse.types';

// Report types
export * from './report.types';

// Schedule types
export * from './schedule.types';

// User types
export * from './user.types';

// Classroom types
export * from './classroom.types';

// Faculty types
export * from './faculty.types';

// Admin types
export * from './admin.types';