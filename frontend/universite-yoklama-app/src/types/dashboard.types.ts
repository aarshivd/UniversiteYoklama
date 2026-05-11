


export interface SystemStatistics {
  totalUsers: number;
  activeUsers: number;
  totalFaculties: number;
  totalDepartments: number;
  totalCourses: number;
  totalClassrooms?: number;
  totalSessions: number;
  totalAttendanceRecords: number;
  pendingExcuses: number;
  pendingDeviceRequests?: number;
  overallAttendanceRate: number;
  lastUpdated: string;
}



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


export interface DepartmentStats {
  departmentName: string;
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
}


export interface AdminDepartmentDashboard {
  statistics: AdminDepartmentStatistics;
  todaySessions: TodaySession[];
  recentActivities: ActivityLog[];
}


export interface TodaySession {
  courseName: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}


export interface ActivityLog {
  id: number;
  timestamp: string;
  activity: string;
  activityType: string;
  entityName: string;
  entityId?: number;
}


export interface PendingExcuse {
  excuseId: number;
  studentName: string;
  studentNumber: string;
  courseName: string;
  submittedDate: string;
  reason: string;
}


export interface AttendanceStats {
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
}



export interface TeacherDashboard {
  statistics: TeacherDashboardStatistics;
  courses: TeacherDashboardCourse[];
  todaySchedule: TodayTeacherSchedule[];
  recentSessions: RecentSession[];
  performance: TeacherPerformance;
  upcomingCourses: TeacherUpcomingCourse[];
  activeSessions?: TeacherActiveSession[];
  riskStudents?: TeacherRiskStudent[];
  coursePerformance?: TeacherCoursePerformance[];
  recentActivities?: TeacherActivityLog[];
}


export interface TeacherDashboardStatistics {
  totalCourses: number;
  totalStudents: number;
  totalSessionsThisMonth: number;
  todaySessions: number;

  todaySessionsCount?: number;
  averageAttendanceRate: number;
  activeSessionsCount: number;
  lowAttendanceCourses: number;

  riskStudentsCount?: number;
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


export interface TeacherDashboardCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  studentCount: number;
  totalSessions: number;
  attendanceRate: number;
  classroomName: string;
  buildingName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}


export interface TeacherPerformance {
  thisMonthAttendanceRate: number;
  lastMonthAttendanceRate: number;
  trendPercentage: number;
  trendDirection: 'up' | 'down' | 'stable';
  mostAttendedCourseId: number;
  mostAttendedCourseName: string;
  leastAttendedCourseId: number;
  leastAttendedCourseName: string;
}


export interface TeacherUpcomingCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  dayOfWeek: number;
  dayName: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  studentCount: number;
}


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
  activeSessionId?: number;
  status: 'Active' | 'InProgress' | 'Upcoming' | 'Completed';
}



export interface StudentDashboard {
  statistics: StudentDashboardStatistics;
  courses: StudentDashboardCourse[];
  todaySchedule: TodayStudentSchedule[];
  recentAttendances: StudentRecentAttendance[];
  performance: StudentPerformance;
  riskCourses: StudentRiskCourse[];
}


export interface StudentDashboardStatistics {
  totalCourses: number;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  overallAttendanceRate: number;
  coursesAtRisk: number;
  todayScheduleCount: number;
}


export interface StudentDashboardCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherName: string;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  attendanceRate: number;
  status: string;
  theoreticalAbsenceLimit: number | null;
  practicalAbsenceLimit: number | null;
  theoreticalAbsences: number;
  practicalAbsences: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}


export interface StudentRecentAttendance {
  sessionId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  checkinTime: string | null;
  isPresent: boolean;
  isValidLocation: boolean | null;
  distanceFromClassroom: number | null;
  status: string;
}


export interface StudentPerformance {
  bestCourseRate: number;
  bestCourseName: string;
  worstCourseRate: number;
  worstCourseName: string;
  consecutiveAttendance: number;
  thisWeekAttendance: number;
  thisWeekTotal: number;
}


export interface StudentRiskCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  riskLevel: string;
  riskType: string;
  currentAbsences: number;
  absenceLimit: number;
  remainingAbsences: number;
}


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
  status: string;
}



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


export interface TopPerformingCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  totalSessions: number;
  totalStudents: number;
  attendanceRate: number;
}


export interface LowPerformingCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  totalSessions: number;
  totalStudents: number;
  attendanceRate: number;
}


export interface RiskStatistics {
  totalRiskStudents: number;
  criticalRiskCount: number;
  warningRiskCount: number;
  coursesWithRisk: number;
}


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


export interface DailyStat {
  date: string;
  sessionsCount: number;
  totalAttendance: number;
  possibleAttendance: number;
  attendanceRate: number;
}


export interface MonthlyStat {
  date: string;
  sessionsCount: number;
  totalAttendance: number;
  possibleAttendance: number;
  attendanceRate: number;
}


export interface AdminDashboard {
  systemStatistics: SystemStatistics;
  recentSessions: RecentSession[];
  topPerformingCourses: TopPerformingCourse[];
  lowPerformingCourses: LowPerformingCourse[];
  monthlyStats: MonthlyStat[];
  riskStatistics: RiskStatistics;
  activeSessions: ActiveSession[];
}

