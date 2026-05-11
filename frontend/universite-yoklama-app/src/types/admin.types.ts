
import type { UserRole } from './user.types';



export interface PromoteToAdminDto {
  teacherId: number;
  departmentId: number;
  note?: string;
}


export interface DemoteToTeacherDto {
  adminId: number;
  note?: string;
}


export interface PromoteToSuperAdminDto {
  adminId: number;
  facultyId: number;
  note?: string;
}


export interface DemoteToAdminDto {
  superAdminId: number;
  departmentId: number;
  note?: string;
}


export interface RoleChangeResult {
  success: boolean;
  message?: string;
  userId: number;
  previousRole?: string;
  newRole?: string;
  changedAt?: string;
}



export interface UserManagementDetail {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserRole;
  studentNumber?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  createdDate: string;
  updatedDate: string;
  promotedBy?: number;
  promotedByName?: string;
  promotedDate?: string;
}


export interface FacultyTeacher {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  departmentId?: number;
  departmentName?: string;
  courseCount: number;
  isActive: boolean;
  canPromoteToAdmin: boolean;
}


export interface FacultyAdmin {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  departmentId?: number;
  departmentName?: string;
  promotedDate?: string;
  promotedByName?: string;
  isActive: boolean;
}



export interface FacultyAttendanceOverview {
  facultyId: number;
  facultyName: string;
  totalDepartments: number;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  departmentSummaries: DepartmentAttendanceSummary[];
}


export interface DepartmentAttendanceSummary {
  departmentId: number;
  departmentName: string;
  departmentCode?: string;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  adminName?: string;
}


export interface FacultyCourseAttendance {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  departmentId?: number;
  departmentName: string;
  teacherId?: number;
  teacherName: string;
  studentCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
}



export interface UniversityAttendanceOverview {
  totalFaculties: number;
  totalDepartments: number;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalAdmins: number;
  totalSuperAdmins: number;
  totalSessions: number;
  overallAttendanceRate: number;
  totalStudentsAtRisk: number;
  facultySummaries: FacultyAttendanceSummary[];
}


export interface FacultyAttendanceSummary {
  facultyId: number;
  facultyName: string;
  facultyCode?: string;
  deanName?: string;
  departmentCount: number;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  studentsExceeded: number;
  studentsContinuing: number;
}


export interface UserRoleDistribution {
  totalUsers: number;
  studentCount: number;
  teacherCount: number;
  adminCount: number;
  superAdminCount: number;
  alfaAdminCount: number;
  activeUsers: number;
  inactiveUsers: number;
  unverifiedUsers: number;
}


export interface SuperAdminListItem {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  facultyId?: number;
  facultyName?: string;
  promotedDate?: string;
  promotedByName?: string;
  isActive: boolean;
}



export type AbsenceRiskLevel = 'Safe' | 'Warning' | 'Critical' | 'Exceeded';


export interface StudentAbsenceLimit {
  studentId: number;
  studentNumber: string;
  studentName: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  theoreticalAbsenceLimit?: number;
  theoreticalTotalSessions: number;
  theoreticalAttendedSessions: number;
  theoreticalAbsences: number;
  theoreticalRemainingAbsences?: number;
  theoreticalRiskLevel: AbsenceRiskLevel;
  practicalAbsenceLimit?: number;
  practicalTotalSessions: number;
  practicalAttendedSessions: number;
  practicalAbsences: number;
  practicalRemainingAbsences?: number;
  practicalRiskLevel: AbsenceRiskLevel;
  overallRiskLevel: AbsenceRiskLevel;
  isAtRisk: boolean;
}


export interface CourseAbsenceLimits {
  courseId: number;
  courseName: string;
  courseCode: string;
  theoreticalLimit?: number;
  practicalLimit?: number;
  studentsAtRisk: number;
  totalStudents: number;
}


export interface AtRiskStudent {
  studentId: number;
  studentName: string;
  studentNumber: string;
  departmentName: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionType: 'Theoretical' | 'Practical';
  attendanceRate: number;
  remainingAbsences: number;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
}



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

