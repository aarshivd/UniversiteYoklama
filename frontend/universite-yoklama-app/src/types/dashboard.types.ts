// ═══════════════════════════════════════════════════════════════════════════════
// DASHBOARD TYPES - Dashboard Tipleri
// Backend: DashboardDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// SYSTEM STATISTICS (AlfaAdmin)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sistem istatistikleri
 * Backend: SystemStatisticsDto
 */
export interface SystemStatistics {
  totalUsers: number;
  activeUsers: number;
  totalFaculties: number;
  totalDepartments: number;
  totalCourses: number;
  totalClassrooms?: number; // Backend'de yok, frontend için optional
  totalSessions: number;
  totalAttendanceRecords: number;
  pendingExcuses: number;
  pendingDeviceRequests?: number; // Backend'de yok, frontend için optional
  overallAttendanceRate: number;
  lastUpdated: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Admin Dashboard istatistikleri
 * Backend: AdminDepartmentStatisticsDto
 */
export interface AdminDepartmentStatistics {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalClassrooms: number;
  activeSessions: number;
  todaySessions: number;
  pendingExcuses: number;
  weeklyAttendanceRate: number;
  monthlyAttendanceRate: number;
  departmentStats: DepartmentStats;
}

/**
 * Bölüm istatistikleri
 * Backend: DepartmentStatsDto
 */
export interface DepartmentStats {
  departmentName: string;
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
}

/**
 * Admin Department Dashboard
 * Backend: AdminDepartmentDashboardDto
 */
export interface AdminDepartmentDashboard {
  statistics: AdminDepartmentStatistics;
  todaySessions: TodaySession[];
  recentActivities: ActivityLog[];
}

/**
 * Bugünkü oturum
 * Backend: TodaySessionDto
 */
export interface TodaySession {
  courseName: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

/**
 * Aktivite log
 * Backend: ActivityLogDto
 */
export interface ActivityLog {
  id: number;
  timestamp: string;
  activity: string;
  activityType: string;
  entityName: string;
  entityId?: number;
}

/**
 * Bekleyen mazeret
 * Backend: PendingExcuseDto
 */
export interface PendingExcuse {
  excuseId: number;
  studentName: string;
  studentNumber: string;
  courseName: string;
  submittedDate: string;
  reason: string;
}

/**
 * Yoklama istatistikleri
 * Backend: AttendanceStatsDto
 */
export interface AttendanceStats {
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// TEACHER DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Teacher Dashboard
 * Backend: TeacherDashboardDto
 */
export interface TeacherDashboard {
  teacherId: number;
  teacherName: string;
  departmentName: string;
  totalCourses: number;
  totalStudents: number;
  activeSessions: number;
  todaySchedule: TodayTeacherSchedule[];
  weeklyAttendanceRate: number;
  monthlyAttendanceRate: number;
}

/**
 * Öğretmen bugünkü program
 * Backend: TodayTeacherScheduleDto
 */
export interface TodayTeacherSchedule {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  buildingName: string;
  studentCount: number;
  sessionType: string;
  hasActiveSession: boolean;
  status: 'Active' | 'InProgress' | 'Upcoming' | 'Completed';
}

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Student Dashboard
 * Backend: StudentDashboardDto
 */
export interface StudentDashboard {
  studentId: number;
  studentName: string;
  studentNumber: string;
  departmentName: string;
  enrolledCourses: number;
  todaySchedule: TodayStudentSchedule[];
  overallAttendanceRate: number;
  riskCourses: number;
}

/**
 * Öğrenci bugünkü program
 * Backend: TodayStudentScheduleDto
 */
export interface TodayStudentSchedule {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  buildingName: string;
  sessionType: string;
  hasActiveSession: boolean;
  activeSessionId?: number;
  alreadyAttended: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED STATISTICS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Son yoklamalar
 * Backend: RecentSessionDto
 */
export interface RecentSession {
  sessionId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  totalStudents: number;
  attendedStudents: number;
  attendanceRate: number;
  isActive: boolean;
}

/**
 * En iyi performans gösteren dersler
 * Backend: TopPerformingCourseDto
 */
export interface TopPerformingCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  totalSessions: number;
  totalStudents: number;
  attendanceRate: number;
}

/**
 * Düşük performanslı dersler
 * Backend: LowPerformingCourseDto
 */
export interface LowPerformingCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  totalSessions: number;
  totalStudents: number;
  attendanceRate: number;
}

/**
 * Risk istatistikleri
 * Backend: RiskStatisticsDto
 */
export interface RiskStatistics {
  totalRiskStudents: number;
  criticalRiskCount: number;
  warningRiskCount: number;
  coursesWithRisk: number;
}

/**
 * Aktif oturum
 * Backend: ActiveSessionDto
 */
export interface ActiveSession {
  sessionId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  classroomName: string;
  startTime: string;
  endTime: string;
  attendedStudents: number;
  totalStudents: number;
  currentAttendanceRate: number;
}

/**
 * Günlük istatistik
 * Backend: DailyStatDto
 */
export interface DailyStat {
  date: string;
  sessionsCount: number;
  totalAttendance: number;
  possibleAttendance: number;
  attendanceRate: number;
}

/**
 * Aylık istatistik
 * Backend: MonthlyStatDto
 */
export interface MonthlyStat {
  date: string;
  sessionsCount: number;
  totalAttendance: number;
  possibleAttendance: number;
  attendanceRate: number;
}

/**
 * Admin Dashboard (Full)
 * Backend: AdminDashboardDto
 */
export interface AdminDashboard {
  systemStatistics: SystemStatistics;
  recentSessions: RecentSession[];
  topPerformingCourses: TopPerformingCourse[];
  lowPerformingCourses: LowPerformingCourse[];
  monthlyStats: MonthlyStat[];
  riskStatistics: RiskStatistics;
  activeSessions: ActiveSession[];
}
