// ═══════════════════════════════════════════════════════════════════════════════
// COURSE TYPES - Ders Tipleri
// Backend: CourseDTOs.cs, SessionTemplateDTOs.cs, SingleSessionDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Ders tipi
 */
export type CourseType = 'Theoretical' | 'Practical' | 'Both';

/**
 * Oturum tipi
 */
export type SessionType = 'Theoretical' | 'Practical';

// ─────────────────────────────────────────────────────────────────────────────
// COURSE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Ders bilgisi
 * Backend: CourseDto
 */
export interface Course {
  id: number;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  departmentId?: number;
  departmentName?: string;
  courseType: CourseType;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  studentCount: number;
  totalSessionCount: number;
  theoreticalSessionCount: number;
  practicalSessionCount: number;
  isActive: boolean;
  createdDate: string;
  sessionTemplates: SessionTemplate[];
  singleSessions: SingleSession[];
  scheduleSummary?: string;
}

/**
 * Ders listesi özet
 * Backend: CourseListItemDto
 */
export interface CourseListItem {
  id: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  departmentName?: string;
  courseType: CourseType;
  studentCount: number;
  sessionCount: number;
  scheduleSummary: string;
  isActive: boolean;
}

/**
 * Ders oluşturma
 * Backend: CreateCourseDto
 */
export interface CreateCourseDto {
  courseName: string;
  courseCode: string;
  teacherId: number;
  sessionTemplates: CreateSessionTemplateDto[];
  absenceLimits?: AbsenceLimitsDto;
}

/**
 * Ders güncelleme
 * Backend: UpdateCourseDto
 */
export interface UpdateCourseDto {
  courseName: string;
  courseCode: string;
  teacherId: number;
  sessionTemplates: CreateSessionTemplateDto[];
  absenceLimits?: AbsenceLimitsDto;
}

/**
 * Devamsızlık limitleri
 * Backend: AbsenceLimitsDto
 */
export interface AbsenceLimitsDto {
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// SESSION TEMPLATE (Haftalık Tekrarlı Oturum)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Oturum şablonu
 * Backend: SessionTemplateDto
 */
export interface SessionTemplate {
  id: number;
  courseId: number;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: SessionType;
  sessionTypeName?: string;
  dayOfWeek: number; // 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
  dayOfWeekName?: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  isActive: boolean;
}

/**
 * Oturum şablonu oluşturma
 * Backend: CreateSessionTemplateDto
 */
export interface CreateSessionTemplateDto {
  sessionType: SessionType;
  dayOfWeek: number;
  classroomId: number;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
}

/**
 * Oturum şablonu güncelleme
 * Backend: UpdateSessionTemplateDto
 */
export interface UpdateSessionTemplateDto extends CreateSessionTemplateDto {}

// ─────────────────────────────────────────────────────────────────────────────
// SINGLE SESSION (Tek Seferlik Oturum)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Tek seferlik oturum
 * Backend: SingleSessionDto
 */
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
  date?: string;       // yyyy-MM-dd
  startTime?: string;  // HH:mm
  endTime?: string;    // HH:mm
  dayOfWeek?: number;
  dayOfWeekName?: string;
  notes?: string;
  isOneTime: boolean;
  isActive: boolean;
  isPast?: boolean;
  isCurrentlyActive?: boolean;
  isUpcoming?: boolean;
}

/**
 * Tek seferlik oturum oluşturma
 * Backend: CreateSingleSessionDto
 */
export interface CreateSingleSessionDto {
  sessionType: SessionType;
  date: string;        // "YYYY-MM-DD"
  classroomId: number;
  startTime: string;   // "HH:mm"
  endTime: string;     // "HH:mm"
  notes?: string;
}

/**
 * Tek seferlik oturum listesi
 * Backend: SingleSessionListItemDto
 */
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

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT ASSIGNMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğrenci derse atama
 * Backend: AssignStudentToCourseDto
 */
export interface AssignStudentDto {
  studentId: number;
  courseId: number;
}

/**
 * Toplu öğrenci atama
 * Backend: BulkAssignStudentsDto
 */
export interface BulkAssignStudentsDto {
  courseId: number;
  studentIds: number[];
}

/**
 * Toplu atama sonucu
 * Backend: BulkAssignResultDto
 */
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

/**
 * Başarısız satır
 * Backend: FailedRowDto
 */
export interface FailedRow {
  row: number;
  studentNumber?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  reason: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONFLICT CHECK
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Çakışma kontrol sonucu
 * Backend: ConflictCheckResult
 */
export interface ConflictCheckResult {
  hasConflict: boolean;
  conflictMessages: string[];
  conflictDetails: ConflictDetail[];
}

/**
 * Çakışma detayı
 * Backend: ConflictDetailDto
 */
export interface ConflictDetail {
  conflictType: 'Teacher' | 'Classroom';
  conflictingCourseId: number;
  conflictingCourseName: string;
  conflictingTime: string;
  message: string;
}

/**
 * Oturum başlatma
 * Backend: StartSessionDto
 */
export interface StartSessionDto {
  courseId: number;
  classroomId: number;
  sessionType?: SessionType;
  validityDurationMinutes?: number;
}
