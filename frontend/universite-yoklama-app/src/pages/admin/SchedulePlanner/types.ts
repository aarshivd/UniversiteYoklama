// =========================================================================
// SCHEDULE PLANNER TYPES
// =========================================================================

// Re-export shared constants and types used by planner components
export { DAYS_OF_WEEK, SESSION_TYPES } from '@/pages/admin/ManageCourses/types';
export type { Teacher } from '@/types/user.types';
export type { Classroom } from '@/types/classroom.types';

// --- Draft (Taslak) Types ---
export interface DraftSessionTemplate {
  tempId: string;
  sessionType: 'Theoretical' | 'Practical';
  dayOfWeek: number;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  isExisting?: boolean;
  originalTemplateId?: number;
}

export interface DraftCourse {
  tempId: string;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  theoreticalAbsenceLimit?: number | null;
  practicalAbsenceLimit?: number | null;
  theoreticalAbsenceLimitPercentage?: number | null;
  practicalAbsenceLimitPercentage?: number | null;
  sessionTemplates: DraftSessionTemplate[];
  isExisting?: boolean;
  originalCourseId?: number;
  isLocked?: boolean;
}

export interface PlannerState {
  targetSemesterId: number | null;
  courses: DraftCourse[];
  validationResult: BatchValidationResult | null;
  isValidating: boolean;
  isApplying: boolean;
  isDirty: boolean;
}

// --- API Response Types ---
export interface SemesterCourseTemplates {
  semesterId: number;
  semesterName: string;
  courseCount: number;
  courses: CourseTemplate[];
}

export interface CourseTemplate {
  originalCourseId: number;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  courseType: string;
  theoreticalAbsenceLimit?: number | null;
  practicalAbsenceLimit?: number | null;
  theoreticalAbsenceLimitPercentage?: number | null;
  practicalAbsenceLimitPercentage?: number | null;
  sessionTemplates: SessionTemplateExport[];
}

export interface SessionTemplateExport {
  originalTemplateId: number;
  sessionType: string;
  dayOfWeek: number;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  startTime: string;
  endTime: string;
}

// --- Batch Validation Types ---
export interface BatchValidationRequest {
  targetSemesterId: number;
  courses: BatchDraftCourse[];
  excludeTemplateIds?: number[];
}

export interface BatchDraftCourse {
  tempId: string;
  courseName: string;
  courseCode: string;
  teacherId: number;
  originalCourseId?: number;
  theoreticalAbsenceLimit?: number | null;
  practicalAbsenceLimit?: number | null;
  theoreticalAbsenceLimitPercentage?: number | null;
  practicalAbsenceLimitPercentage?: number | null;
  sessionTemplates: BatchDraftSession[];
}

export interface BatchDraftSession {
  tempId: string;
  sessionType: string;
  dayOfWeek: number;
  classroomId: number;
  startTime: string;
  endTime: string;
  originalTemplateId?: number;
}

export interface BatchValidationResult {
  isValid: boolean;
  totalCourses: number;
  totalSessions: number;
  conflictCount: number;
  warningCount: number;
  conflicts: BatchConflict[];
}

export interface BatchConflict {
  conflictType: string;
  severity: string;
  message: string;
  course1TempId: string;
  course1Name: string;
  course1Code: string;
  session1TempId: string;
  session1Day: string;
  session1Time: string;
  course2TempId?: string | null;
  course2Name?: string | null;
  course2Code?: string | null;
  session2TempId?: string | null;
  session2Day?: string | null;
  session2Time?: string | null;
  resourceName: string;
}

export interface BatchApplyResult {
  success: boolean;
  coursesCreated: number;
  coursesUpdated: number;
  sessionsCreated: number;
  courseSemesterAssignments: number;
  errorMessage?: string | null;
}

// =========================================================================
// DnD (SÜRÜKLE-BIRAK) TYPES
// =========================================================================

// Basitleştirilmiş ders (sürükle-bırak modu — saat/gün/derslik yok)
export interface DnDDraftCourse {
  tempId: string;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  theoreticalSessionCount: number;
  practicalSessionCount: number;
  theoreticalAbsenceLimit?: number | null;
  practicalAbsenceLimit?: number | null;
  theoreticalAbsenceLimitPercentage?: number | null;
  practicalAbsenceLimitPercentage?: number | null;
  theoreticalClassroomId?: number;
  theoreticalClassroomName?: string;
  theoreticalBuildingName?: string;
  practicalClassroomId?: number;
  practicalClassroomName?: string;
  practicalBuildingName?: string;
  isExisting: boolean;
  originalCourseId?: number;
  isLocked: boolean;
}

// Planlanmamış oturum (palette'de, sürüklenebilir)
export interface UnscheduledSession {
  tempId: string;
  courseTempId: string;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  sessionType: 'Theoretical' | 'Practical';
  sessionIndex: number;
  isExisting: boolean;
  originalTemplateId?: number;
}

// Planlanmış oturum (takvimde yerleşmiş)
export interface ScheduledSession extends UnscheduledSession {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
}

// Client-side çakışma bilgisi
export interface LocalConflict {
  type: 'teacher' | 'classroom';
  session1Id: string;
  session2Id: string;
  message: string;
}

// DnD planlayıcı durumu
export interface DnDPlannerState {
  targetSemesterId: number | null;
  courses: DnDDraftCourse[];
  unscheduledSessions: UnscheduledSession[];
  scheduledSessions: ScheduledSession[];
  conflicts: LocalConflict[];
  validationResult: BatchValidationResult | null;
  isValidating: boolean;
  isApplying: boolean;
  isDirty: boolean;
}

// DnD grid sabitleri
export const DND_TIME_SLOTS = Array.from({ length: 25 }, (_, i) => {
  const hour = Math.floor(i / 2) + 8;
  const minute = (i % 2) * 30;
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}); // 08:00, 08:30, 09:00, ..., 20:00

export const DND_DAYS = [
  { value: 1, label: 'Pazartesi', shortLabel: 'Pzt' },
  { value: 2, label: 'Salı', shortLabel: 'Sal' },
  { value: 3, label: 'Çarşamba', shortLabel: 'Çar' },
  { value: 4, label: 'Perşembe', shortLabel: 'Per' },
  { value: 5, label: 'Cuma', shortLabel: 'Cum' },
  { value: 6, label: 'Cumartesi', shortLabel: 'Cmt' },
];
