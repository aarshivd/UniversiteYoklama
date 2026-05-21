
export type { SessionType, CourseType } from '@/utils/constants';

import type { SessionType, CourseType } from '@/utils/constants';



export interface Course {
  id: number;
  courseName: string;
  courseCode: string;
  teacherId?: number | null;
  teacherName: string;
  departmentId?: number | null;
  departmentName?: string;

  semesterId: number;
  semesterName?: string;

  copiedFromCourseId?: number | null;
  courseType: CourseType;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  theoreticalAbsenceLimitPercentage?: number;
  practicalAbsenceLimitPercentage?: number;
  studentCount: number;
  totalSessionCount: number;
  theoreticalSessionCount: number;
  practicalSessionCount: number;
  enrolledStudents?: number;
  totalSessions?: number;
  attendanceRate?: number;
  atRiskCount?: number;
  isActive: boolean;
  createdDate: string;
  sessionTemplates: SessionTemplate[];
  singleSessions: SingleSession[];
  scheduleSummary?: string;
}


export interface CourseListItem {
  id: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  departmentName?: string;
  semesterId: number;
  semesterName?: string;
  courseType: CourseType;
  studentCount: number;
  sessionCount: number;
  scheduleSummary: string;
  isActive: boolean;
}


export interface CreateCourseDto {
  courseName: string;
  courseCode: string;
  teacherId: number;
  semesterId: number;
  sessionTemplates: CreateSessionTemplateDto[];
  absenceLimits?: AbsenceLimitsDto;
}


export interface UpdateCourseDto {
  courseName: string;
  courseCode: string;
  teacherId: number;
  sessionTemplates: CreateSessionTemplateDto[];
  absenceLimits?: AbsenceLimitsDto;
}


export interface CopyCourseToSemesterRequest {
  targetSemesterId: number;
}


export interface CourseSemesterPresence {
  courseId: number;
  semesterId: number;
  semesterName: string;
  semesterCode: string;
  isActive: boolean;
}


export interface AbsenceLimitsDto {
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  theoreticalAbsenceLimitPercentage?: number;
  practicalAbsenceLimitPercentage?: number;
}



export interface SessionTemplate {
  id: number;
  courseId: number;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: SessionType;
  sessionTypeName?: string;
  dayOfWeek: number;
  dayOfWeekName?: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}


export interface CreateSessionTemplateDto {
  sessionType: SessionType;
  dayOfWeek: number;
  classroomId: number;
  startTime: string;
  endTime: string;
}


export interface UpdateSessionTemplateDto extends CreateSessionTemplateDto {}



export interface SingleSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: SessionType;
  sessionTypeName?: string;
  startDateTime: string;
  endDateTime: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  dayOfWeek?: number;
  dayOfWeekName?: string;
  teacherId?: number;
  teacherName?: string;
  notes?: string;
  isOneTime: boolean;
  isActive: boolean;
  isPast?: boolean;
  isCurrentlyActive?: boolean;
  isUpcoming?: boolean;
}


export interface CreateSingleSessionDto {
  sessionType: SessionType;
  date: string;
  classroomId: number;
  startTime: string;
  endTime: string;
  notes?: string;
  teacherId?: number;
}


export interface SingleSessionListItem {
  id: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  sessionTypeName: string;
  startDateTime: string;
  endDateTime: string;
  dateFormatted: string;
  timeRange: string;
  isActive: boolean;
}



export interface AssignStudentDto {
  studentId: number;
  courseId: number;
}


export interface BulkAssignStudentsDto {
  courseId: number;
  studentIds: number[];
}


export interface BulkAssignResult {
  totalRows: number;
  assigned: number;
  reactivated: number;
  alreadyAssigned: number;
  successCount: number;
  failCount: number;
  failedRows: FailedRow[];
  messages: string[];
}


export interface FailedRow {
  row: number;
  studentNumber?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  reason: string;
}



export interface ConflictCheckResult {
  hasConflict: boolean;
  conflictMessages: string[];
  conflictDetails: ConflictDetail[];
}


export interface ConflictDetail {
  conflictType: 'Teacher' | 'Classroom';
  conflictingCourseId: number;
  conflictingCourseName: string;
  conflictingTime: string;
  message: string;
}


export interface StartSessionDto {
  courseId: number;
  classroomId: number;
  sessionType?: SessionType;
  validityDurationMinutes?: number;
}


export interface UpdateSingleSessionDto {
  sessionType: SessionType;
  date: string;
  classroomId: number;
  startTime: string;
  endTime: string;
  notes?: string;
  teacherId?: number;
}


export interface RemoveStudentFromCourseDto {
  courseId: number;
  studentId: number;
}

