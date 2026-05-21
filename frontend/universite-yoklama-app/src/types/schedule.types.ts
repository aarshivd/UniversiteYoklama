
import type { SessionType } from './course.types';
import type { UserRole } from '@/utils/constants';



export interface WeeklySchedule {
  userId: number;
  userName: string;
  userRole: UserRole;
  departmentId?: number;
  departmentName?: string;
  days: ScheduleDay[];
  totalSessionCount: number;
}


export interface ScheduleDay {
  dayOfWeek: number;
  dayName: string;
  sessions: ScheduleSession[];
  sessionCount: number;
}


export interface ScheduleSession {
  sessionTemplateId: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  startTime: string;
  endTime: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: SessionType;
  sessionTypeName?: string;
  teacherId?: number;
  teacherName?: string;
}



export interface ExpandedSession {
  id: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherId?: number;
  teacherName: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: SessionType;
  sessionTypeName?: string;
  date: string;
  startTime: string;
  endTime: string;
  startDateTime: string;
  endDateTime: string;
  isOneTime: boolean;
  templateId?: number;
  singleSessionId?: number;
  examSessionId?: number;
  examType?: 'Midterm' | 'Final' | 'Makeup' | string;
  examTypeName?: string;
  notes?: string;
  hasOverride?: boolean;
  overrideId?: number;
  isPast?: boolean;
  isCurrentlyActive?: boolean;
  isUpcoming?: boolean;
}



export interface ExpandedScheduleFilter {
  startDate: string;
  endDate: string;
  courseId?: number;
  teacherId?: number;
  studentId?: number;
  classroomId?: number;
  sessionType?: SessionType;
}


export interface WeeklyScheduleFilter {
  userId?: number;
  departmentId?: number;
}



export interface TeacherSessionsFilter {
  teacherId: number;
  startDate?: string;
  endDate?: string;
  courseId?: number;
}


export interface StudentSessionsFilter {
  studentId: number;
  startDate?: string;
  endDate?: string;
  courseId?: number;
}


export interface CourseSessionsResponse {
  courseId: number;
  courseName: string;
  sessions: ExpandedSession[];
}

