// ═══════════════════════════════════════════════════════════════════════════════
// SCHEDULE TYPES - Program Tipleri
// Backend: SessionTemplateDTOs.cs (WeeklyScheduleDto, ExpandedSessionDto) karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

import type { SessionType } from './course.types';
import type { UserRole } from '@/utils/constants';

// ─────────────────────────────────────────────────────────────────────────────
// WEEKLY SCHEDULE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Haftalık program
 * Backend: WeeklyScheduleDto
 */
export interface WeeklySchedule {
  userId: number;
  userName: string;
  userRole: UserRole;
  departmentId?: number;
  departmentName?: string;
  days: ScheduleDay[];
  totalSessionCount: number;
}

/**
 * Gün programı
 * Backend: ScheduleDayDto
 */
export interface ScheduleDay {
  dayOfWeek: number;
  dayName: string;
  sessions: ScheduleSession[];
  sessionCount: number;
}

/**
 * Program oturumu
 * Backend: ScheduleSessionDto
 */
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

// ─────────────────────────────────────────────────────────────────────────────
// EXPANDED SESSION (Tarih Aralığı için Genişletilmiş Oturumlar)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Genişletilmiş oturum
 * Backend: ExpandedSessionDto
 */
export interface ExpandedSession {
  id: string; // "template_{TemplateId}_{Date}" veya "single_{SingleSessionId}"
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
  date: string;           // ISO date
  startTime: string;      // TimeSpan as string
  endTime: string;        // TimeSpan as string
  startDateTime: string;  // ISO datetime
  endDateTime: string;    // ISO datetime
  isOneTime: boolean;
  templateId?: number;
  singleSessionId?: number;
  notes?: string;
  isPast?: boolean;
  isCurrentlyActive?: boolean;
  isUpcoming?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// SCHEDULE FILTERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Genişletilmiş program filtresi
 */
export interface ExpandedScheduleFilter {
  startDate: string;     // YYYY-MM-DD
  endDate: string;       // YYYY-MM-DD
  courseId?: number;
  teacherId?: number;
  studentId?: number;
  classroomId?: number;
  sessionType?: SessionType;
}

/**
 * Haftalık program filtresi
 */
export interface WeeklyScheduleFilter {
  userId?: number;
  departmentId?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// TEACHER/STUDENT SESSIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğretmen oturumları filtresi
 */
export interface TeacherSessionsFilter {
  teacherId: number;
  startDate?: string;
  endDate?: string;
  courseId?: number;
}

/**
 * Öğrenci oturumları filtresi
 */
export interface StudentSessionsFilter {
  studentId: number;
  startDate?: string;
  endDate?: string;
  courseId?: number;
}

/**
 * Ders oturumları
 */
export interface CourseSessionsResponse {
  courseId: number;
  courseName: string;
  sessions: ExpandedSession[];
}
