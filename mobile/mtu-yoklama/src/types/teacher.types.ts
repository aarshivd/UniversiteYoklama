// Backend DTO mirror types for teacher features.
// Keep fields aligned with `backend/UniversiteYoklamaAPI/DTOs/*`.

export enum AttendanceStatus {
  PresentOnTime = 0,
  PresentLate = 1,
  PresentTooLate = 2,
  PresentInvalidLocation = 3,
  Absent = 4,
  Excused = 5,
  Pending = 6,
}

export type ExamType = 'Midterm' | 'Final' | 'Makeup';

export type SessionType = 'Theoretical' | 'Practical';

export type CourseStatus = 'Excellent' | 'Good' | 'Warning' | 'Critical';

// ─── Dashboard ─────────────────────────────────────────────

export interface TeacherStatistics {
  totalCourses: number;
  totalStudents: number;
  activeSessionsCount: number;
  todaySessionsCount: number;
  averageAttendanceRate: number;
  riskStudentsCount: number;
  /** Tüm zamanlar boyunca sonuçlandırılmış oturum sayısı (ders + sınav). */
  totalCompletedSessionsAllTime?: number;
}

export interface TeacherTodaySchedule {
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  buildingName?: string;
  sessionType: SessionType;
  startTime: string;
  endTime: string;
  sessionTemplateId?: number;
  hasActiveSession: boolean;
  activeSessionId?: number;
  enrolledCount: number;
  status: string;
}

export interface TeacherActiveSession {
  sessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  startTime: string;
  endTime: string;
  attendeeCount: number;
  enrolledCount: number;
  attendanceRate: number;
  sessionCode: string;
}

export interface TeacherRiskStudent {
  studentId: number;
  studentNumber: string;
  fullName: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  riskLevel: 'Critical' | 'Warning';
  attendanceRate: number;
  currentAbsences: number;
  absenceLimit: number;
  remainingAbsences: number;
}

export interface TeacherCoursePerformance {
  courseId: number;
  courseCode: string;
  courseName: string;
  attendanceRate: number;
  totalSessions: number;
  enrolledStudents: number;
  atRiskCount: number;
}

export interface TeacherActivityLog {
  id: number;
  actionType: string;
  description: string;
  timestamp: string;
  courseName?: string;
}

export interface TeacherDashboard {
  statistics: TeacherStatistics;
  todaySchedule: TeacherTodaySchedule[];
  activeSessions: TeacherActiveSession[];
  riskStudents: TeacherRiskStudent[];
  coursePerformance: TeacherCoursePerformance[];
  recentActivities: TeacherActivityLog[];
}

// ─── Upcoming & Live Sessions ──────────────────────────────

export interface UpcomingSession {
  sessionTemplateId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  buildingName?: string;
  sessionType: SessionType;
  // Backend (UpcomingSessionDto) gönderdiği gibi: HH:mm string
  startTime: string;
  endTime: string;
  durationMinutes: number;
  tolerance: number;
  canStart: boolean;
  minutesUntilStart: number;
  hasActiveSession: boolean;
  activeSessionId?: number;
  isFinalized: boolean;
}

export interface UpcomingExamSession {
  examSessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  buildingName?: string;
  examType: ExamType;
  examTypeName: string;
  startDateTime: string;
  endDateTime: string;
  durationMinutes: number;
  isReady: boolean;
  minutesUntilStart: number;
  hasActiveSession: boolean;
  activeSessionId?: number;
  notes?: string;
}

export interface StartAttendanceDto {
  sessionTemplateId: number;
  durationMinutes: number;
}

export interface StartExamAttendanceDto {
  examSessionId: number;
  durationMinutes: number;
}

export interface AttendanceSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  teacherId: number;
  sessionCode: string;
  qrCodeData: string;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
  isActive: boolean;
  isFinalized: boolean;
  attendeeCount: number;
  enrolledStudentsCount: number;
  attendanceRate: number;
  examSessionId?: number;
  examType?: ExamType;
}

export interface StudentAttendanceStatus {
  studentId: number;
  studentNumber: string;
  fullName: string;
  isPresent: boolean;
  checkinTime?: string;
  distanceFromClassroom?: number;
  isLocationValid: boolean;
  status: AttendanceStatus;
  statusText: string;
  isExcused: boolean;
  verifiedByTeacher: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
  profilePhotoUpdatedAt?: string | null;
}

export interface LiveSessionData {
  sessionId: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  sessionCode: string;
  qrCodeData: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  isFinalized: boolean;
  totalEnrolled: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  students: StudentAttendanceStatus[];
  examSessionId?: number;
  examType?: ExamType;
  autoRefreshEnabled: boolean;
  blockGroupId?: string;
  blockOwnerSessionId?: number;
  blockSize?: number;
  blockMembers?: {
    sessionId: number;
    sessionTemplateId?: number;
    startTime: string;
    endTime: string;
    isOwner: boolean;
    sessionType: string;
    isFinalized: boolean;
  }[];
}

export interface RefreshQrResult {
  /** Backend'den dönen — bazı varyantlarda success+newQrCodeData formatında, bazılarında doğrudan field. */
  success?: boolean;
  newQrCodeData?: string;
  newSessionCode?: string;
  expiresAt?: string;
  /** True ise refresh atlandı (4sn cooldown), mevcut QR döndürüldü. */
  cooldownSkipped?: boolean;
  // Eski format alanları (geriye dönük uyumluluk)
  sessionCode?: string;
  qrCodeData?: string;
  refreshedAt?: string;
}

export interface FinalizeAttendanceDto {
  // Backend expects `verifiedStudentIds` — camelCase of VerifiedStudentIds.
  verifiedStudentIds: number[];
}

// ─── Schedule ─────────────────────────────────────────────

export interface ExpandedSession {
  sessionTemplateId?: number;
  singleSessionId?: number;
  examSessionId?: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomId: number;
  classroomName: string;
  buildingName?: string;
  sessionType: SessionType | 'Exam';
  examType?: ExamType;
  startDateTime: string;
  endDateTime: string;
  dayOfWeek: number;
  isRecurring: boolean;
  hasAttendanceSession?: boolean;
  activeAttendanceSessionId?: number;
  hasOverride?: boolean;
  isCancelled?: boolean;
  overrideClassroomName?: string | null;
  overrideTeacherName?: string | null;
  overrideNotes?: string | null;
  canCheckIn?: boolean;
}

export interface WeeklyScheduleDay {
  dayOfWeek: number;
  dateLabel: string;
  sessions: ExpandedSession[];
}

export interface WeeklySchedule {
  weekStartDate: string;
  weekEndDate: string;
  days: WeeklyScheduleDay[];
}

// ─── Teacher Courses ──────────────────────────────────────

export interface TeacherCourseSummary {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  departmentId?: number;
  departmentName?: string;
  enrolledStudents: number;
  totalSessions: number;
  attendanceRate: number;
  atRiskCount: number;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  sessionTemplates: TeacherSessionTemplate[];
}

export interface TeacherSessionTemplate {
  id: number;
  classroomId: number;
  classroomName: string;
  buildingName?: string;
  sessionType: SessionType;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface CourseStudent {
  studentId: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  attendanceRate: number;
  attendedSessions: number;
  totalSessions: number;
  status: CourseStatus;
  theoreticalAbsences: number;
  practicalAbsences: number;
  isAtRisk: boolean;
  profilePhotoUpdatedAt?: string | null;
}

// ─── Exams ────────────────────────────────────────────────

export interface ExamSessionSummary {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomId: number;
  classroomName: string;
  semesterId: number;
  teacherId?: number;
  teacherName?: string;
  examType: ExamType;
  startDateTime: string;
  endDateTime: string;
  notes?: string;
  durationMinutes: number;
}

export interface CourseExamStatus {
  courseId: number;
  courseCode: string;
  courseName: string;
  hasMidterm: boolean;
  hasFinal: boolean;
  hasMakeup: boolean;
  midtermId?: number;
  finalId?: number;
  makeupId?: number;
}

// ─── Session History ──────────────────────────────────────

export interface TeacherSessionHistoryItem {
  sessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
  totalEnrolled: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  attendanceRate: number;
  isActive: boolean;
  isFinalized: boolean;
  examType?: ExamType;
}

export interface SessionHistoryFilters {
  courseId?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: 'all' | 'active' | 'completed' | 'finalized';
}

export interface SessionDetailRecord {
  studentId: number;
  studentNumber: string;
  fullName: string;
  status: AttendanceStatus;
  statusText: string;
  isPresent: boolean;
  isExcused: boolean;
  checkinTime?: string;
  distanceFromClassroom?: number;
  excuseReason?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
  profilePhotoUpdatedAt?: string | null;
}

export interface SessionDetail {
  session: TeacherSessionHistoryItem;
  records: SessionDetailRecord[];
}

// ─── Reports ──────────────────────────────────────────────

export type ReportPeriod = 'week' | 'month' | 'semester';

export interface ReportFilter {
  period?: ReportPeriod;
  courseId?: number | null;
  semesterId?: number | null;
}

/** Single row returned by `/reports/teacher/{id}/courses-overview` (backend `TeacherCourseOverviewDto`). */
export interface TeacherCourseOverview {
  courseId: number;
  courseCode: string;
  courseName: string;
  departmentName: string;
  courseType: string;
  enrolledStudentsCount: number;
  totalSessionsCount: number;
  completedSessionsCount: number;
}

/** Aggregated summary computed client-side from `TeacherCourseOverview[]`. */
export interface TeacherCoursesOverview {
  totalCourses: number;
  totalStudents: number;
  totalSessions: number;
  avgAttendanceRate: number;
  atRiskStudents: number;
}

export interface TeacherCourseReport {
  courseId: number;
  courseCode: string;
  courseName: string;
  totalSessions: number;
  enrolledStudents: number;
  presentAvg: number;
  absentAvg: number;
  attendanceRate: number;
  atRiskCount: number;
  criticalCount: number;
  monthlyTrend: { label: string; rate: number }[];
}

export interface TeacherRiskSummary {
  totalAtRisk: number;
  criticalCount: number;
  warningCount: number;
  riskyStudents: TeacherRiskStudent[];
  riskyCoursesCount: number;
}

export interface TeacherCourseSessionReport {
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceStartTime?: string;
  attendanceEndTime?: string;
  attendedStudentsCount: number;
  enrolledStudentsCount: number;
  sessionType: string; // 'Theoretical' | 'Practical' | 'Exam'
  classroomName: string;
  buildingName: string;
  isCompleted: boolean;
  examSessionId?: number;
  examType?: string;
  examTypeName?: string;
  blockGroupId?: string;
  blockSize?: number;
}

export interface SessionStudentAttendanceItem {
  studentId: number;
  studentName: string;
  studentNumber: string;
  checkinTime?: string;
  isPresent: boolean;
  isValidLocation?: boolean;
  distanceFromClassroom?: number;
  attendanceStatus: string; // 'Attended' | 'NotAttended' | 'Excused'
  attendanceStatusKey?: string;
  notAttendedReason?: string;
  isAtRiskInCourse: boolean;
  totalAbsencesInCourse: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
  profilePhotoUpdatedAt?: string | null;
}

export interface SessionReport {
  sessionId: number;
  sessionCode?: string;
  sessionType?: string;
  sessionDate?: string;
  classroomId?: number;
  classroomName: string;
  buildingName?: string;
  startTime: string;
  endTime: string;
  courseId?: number;
  courseName: string;
  courseCode: string;
  teacherName?: string;
  totalEnrolled: number;
  totalPresent?: number;
  totalAbsent?: number;
  validLocationCount?: number;
  invalidLocationCount?: number;
  attendanceRate: number;
  studentsAttendance?: SessionStudentAttendanceItem[];
  // Mobile legacy fallbacks (older endpoint shape)
  present?: number;
  absent?: number;
  excused?: number;
  students?: SessionDetailRecord[];
}
