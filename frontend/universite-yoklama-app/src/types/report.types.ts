
import type { SessionType } from './course.types';


export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical' | 'Warning' | 'Exceeded';


export type Trend = 'Improving' | 'Stable' | 'Deteriorating';



export interface StudentCourseReport {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherName: string;
  totalSessions: number;
  totalTheoreticalSessions: number;
  totalPracticalSessions: number;
  attendedSessions: number;
  attendedTheoreticalSessions: number;
  attendedPracticalSessions: number;
  missedSessions: number;
  missedTheoreticalSessions: number;
  missedPracticalSessions: number;
  validLocationAttendance: number;
  invalidLocationAttendance: number;
  attendancePercentage: number;
  theoreticalAttendancePercentage: number;
  practicalAttendancePercentage: number;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  remainingTheoreticalAbsences: number;
  remainingPracticalAbsences: number;
  status: string;
  theoreticalStatus: string;
  practicalStatus: string;
}


export interface StudentSessionDetail {
  sessionId: number;
  sessionDate: string;
  sessionType: SessionType;
  classroomName: string;
  startTime: string;
  endTime: string;
  isPresent: boolean;
  isExcused: boolean;
  attendanceTime?: string;
  isLocationValid?: boolean;
  distanceFromClassroom?: number;
}


export interface StudentAtRiskDetail {
  studentId: number;
  studentName: string;
  studentNumber: string;
  departmentName: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionType: string;
  totalSessions: number;
  attendedSessions: number;
  absenceLimit: number;
  remainingAbsences: number;
  attendanceRate: number;
  riskLevel: RiskLevel;
}



export interface CourseAttendanceReport {
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherId: number;
  teacherName: string;
  departmentName?: string;
  totalStudents: number;
  totalSessions: number;
  totalTheoreticalSessions: number;
  totalPracticalSessions: number;
  averageAttendanceRate: number;
  theoreticalAttendanceRate: number;
  practicalAttendanceRate: number;
  studentsAtRisk: number;
  sessionReports?: SessionReport[];
  studentSummaries?: StudentSummary[];
}


export interface StudentSummary {
  studentId: number;
  studentName: string;
  studentNumber: string;
  attendedSessions: number;
  totalSessions: number;
  attendancePercentage: number;
  attendedTheoreticalSessions: number;
  totalTheoreticalSessions: number;
  theoreticalAttendancePercentage: number;
  attendedPracticalSessions: number;
  totalPracticalSessions: number;
  practicalAttendancePercentage: number;
  status: string;
  lastAttendance?: string;
  isAtRisk: boolean;
  riskType?: string;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  theoreticalRemainingAbsences?: number;
  practicalRemainingAbsences?: number;
}


export interface SessionReport {
  sessionId: number;
  sessionDate: string;
  sessionType: SessionType;
  classroomName: string;
  startTime: string;
  endTime: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  excusedStudents: number;
  attendanceRate: number;
}


export interface CourseRiskAnalysis {
  courseId: number;
  courseCode: string;
  courseName: string;
  totalEnrolledStudents?: number;
  studentsAtRisk: number;
  studentsAtCriticalRisk?: number;
  riskPercentage?: number;
  riskStudents: RiskStudent[];
  totalStudents?: number;
  criticalRiskCount?: number;
  highRiskCount?: number;
  mediumRiskCount?: number;
  lowRiskCount?: number;
}


export interface RiskStudent {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courseId?: number;
  courseName?: string;
  theoreticalAbsences?: number;
  practicalAbsences?: number;
  theoreticalLimit?: number;
  practicalLimit?: number;
  theoreticalRiskLevel?: string;
  practicalRiskLevel?: string;
  overallRiskLevel?: string;
  lastAttendanceDate?: string;
  theoreticalAttendanceRate?: number;
  practicalAttendanceRate?: number;
  remainingTheoreticalAbsences?: number;
  remainingPracticalAbsences?: number;
  riskLevel?: RiskLevel;
  trend?: Trend;
}



export interface TeacherCourseOverview {
  teacherId: number;
  teacherName: string;
  departmentName: string;
  totalCourses: number;
  totalStudents: number;
  totalSessions: number;
  overallAttendanceRate: number;
  studentsAtRisk: number;
  courses: TeacherCourseItem[];
}


export interface TeacherCourseItem {
  courseId: number;
  courseName: string;
  courseCode: string;
  studentCount: number;
  sessionCount: number;
  attendanceRate: number;
  studentsAtRisk: number;
}


export interface TeacherSessionSummary {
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
  sessionType: SessionType;
  classroomName: string;
  buildingName: string;
  isCompleted: boolean;
  examSessionId?: number;
  examType?: string;
  examTypeName?: string;
  blockGroupId?: string;
  isBlockOwner?: boolean;
  blockSize?: number;
  blockMemberSessionIds?: number[];
}


export interface TeacherRiskSummary {
  teacherId: number;
  teacherName?: string;
  totalCourses?: number;
  totalStudents?: number;
  totalRiskStudents: number;
  totalStudentsAtRisk?: number;
  criticalRiskCount: number;
  highRiskCount: number;
  courseRisks: CourseRiskAnalysis[];
  courseRiskSummaries?: CourseRiskSummary[];
}


export interface CourseRiskSummary {
  courseId: number;
  courseName: string;
  courseCode: string;
  studentsAtRisk: number;
  criticalCount: number;
  highCount: number;
}



export interface AdminReport {
  departmentId: number;
  departmentName: string;
  facultyName?: string;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  studentsAtRisk: number;
  pendingExcuses: number;
  courseOverviews?: AdminCourseOverview[];
  dailyAttendance?: Array<{
    date: string;
    totalSessions: number;
    totalAttendance: number;
    attendanceRate: number;
  }>;
}


export interface AdminCourseOverview {
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherName: string;
  departmentName: string;
  enrolledStudentsCount: number;
  totalSessionsCount: number;
  completedSessionsCount: number;
  plannedTotalSessionsCount: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
}


export interface CourseSessionSummary {
  sessionId: number;
  courseName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceStartTime?: string;
  attendanceEndTime?: string;
  attendedStudentsCount: number;
  enrolledStudentsCount: number;
  sessionType: string;
  classroomName: string;
  buildingName: string;
  isCompleted: boolean;
  examSessionId?: number;
  examType?: string;
  examTypeName?: string;
  blockGroupId?: string;
  isBlockOwner?: boolean;
  blockSize?: number;
  blockMemberSessionIds?: number[];
}


export interface SessionAttendanceReport {
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceStartTime: string;
  attendanceEndTime: string;
  sessionType: string;
  classroomName: string;
  buildingName: string;
  teacherName: string;
  enrolledStudentsCount: number;
  attendedStudentsCount: number;
  absentStudentsCount: number;
  outOfClassStudentsCount: number;
  excusedStudentsCount: number;
  attendanceRate: number;
  studentAttendances: SessionStudentAttendanceItem[];
}


export interface SessionStudentAttendanceItem {
  recordId: number;
  studentId: number;
  studentNumber: string;
  studentName: string;
  isPresent: boolean;
  attendanceTime?: string;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  attendanceStatus: string;
  isExcused: boolean;
  excuseReason?: string;
  excuseStatus?: string;
  attemptCount: number;
  lastAttemptTime?: string;
  lastFailureReason?: string;

  markSource?: 'Qr' | 'Manual' | 'Excuse' | 'AdminOverride';
  markedByName?: string | null;

  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;

  profilePhotoUpdatedAt?: string | null;
}



export interface DetailedSessionReport {
  sessionId: number;
  sessionCode: string;
  sessionType: string;
  sessionDate: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  startTime: string;
  endTime: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  validLocationCount: number;
  invalidLocationCount: number;
  attendanceRate: number;
  studentsAttendance: SessionStudentAttendance[];
}


export interface SessionStudentAttendance {
  studentId: number;
  studentName: string;
  studentNumber: string;
  checkinTime?: string;
  isPresent: boolean;
  isValidLocation?: boolean;
  distanceFromClassroom?: number;
  attendanceStatus: string;
  notAttendedReason?: string;
  isAtRiskInCourse: boolean;
  totalAbsencesInCourse: number;

  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;

  profilePhotoUpdatedAt?: string | null;
}



export interface FacultyCompleteReport {
  facultyName: string;
  totalDepartments: number;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  totalStudentsAtRisk: number;
  departments: DepartmentCompleteReport[];
}


export interface DepartmentCompleteReport {
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  courses: CourseCompleteReport[];
}


export interface CourseCompleteReport {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherName: string;
  studentCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
  sessions: SessionSummaryReport[];
}


export interface SessionSummaryReport {
  sessionId: number;
  sessionDate: string;
  startTime: string;
  endTime: string;
  sessionType: string;
  classroomName: string;
  enrolledStudents: number;
  attendedStudents: number;
  attendanceRate: number;
}



export interface ReportFilter {
  startDate?: string;
  endDate?: string;
  courseId?: number;
  teacherId?: number;
  studentId?: number;
  departmentId?: number;
  facultyId?: number;
  sessionType?: SessionType;
  riskLevel?: RiskLevel;
  semesterId?: number;
}



export interface ExamAttendanceReport {
  examSessionId: number;
  courseId: number;
  attendanceSessionId?: number;
  courseName: string;
  courseCode: string;
  examType: string;
  examTypeName: string;
  examDate: string;
  timeRange: string;
  classroomName: string;
  teacherName?: string;
  enrolledCount: number;
  attendedCount: number;
  attendanceRate: number;
  isFinalized: boolean;
  outOfClassCount: number;
  excusedCount: number;
  students: ExamStudentAttendance[];
}


export interface ExamStudentAttendance {
  studentNumber: string;
  studentName: string;
  isPresent: boolean;
  attendanceTime?: string;
  status: string;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  isExcused: boolean;
  excuseReason?: string;
  excuseStatus?: string;
}

