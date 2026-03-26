// ═══════════════════════════════════════════════════════════════════════════════
// SEMESTER TYPES - Dönem Tipleri
// Backend: SemesterDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Dönem durumu
 */
export type SemesterStatus = 'Aktif' | 'Gelecek' | 'Geçmiş';

/**
 * Dönem bilgisi
 * Backend: SemesterDto
 */
export interface Semester {
  id: number;
  semesterCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  academicYear: string;
  isActive: boolean;
  courseCount: number;
  totalWeeks: number;
  status: SemesterStatus;
  createdDate: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}

/**
 * Dönem listesi özeti
 * Backend: SemesterListItemDto
 */
export interface SemesterListItem {
  id: number;
  semesterCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: SemesterStatus;
  courseCount: number;
  totalWeeks: number;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}

/**
 * Dönem oluşturma
 * Backend: CreateSemesterDto
 */
export interface CreateSemesterDto {
  name: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
  semesterCode?: string;
  academicYear?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}

/**
 * Dönem güncelleme
 * Backend: UpdateSemesterDto
 */
export interface UpdateSemesterDto {
  name: string;
  startDate: string;
  endDate: string;
  semesterCode?: string;
  academicYear?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}

/**
 * Dersleri döneme atama
 * Backend: AssignCoursesToSemesterDto
 */
export interface AssignCoursesToSemesterDto {
  semesterId: number;
  courseIds: number[];
}

/**
 * Dönem bazlı ders bilgisi
 * Backend: SemesterCourseDto
 */
export interface SemesterCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  studentCount: number;
  sessionCount: number;
  isActive: boolean;
  assignedDate: string;
}

/**
 * Toplu atama sonucu
 * Backend: SemesterAssignmentResultDto
 */
export interface SemesterAssignmentResult {
  totalRequested: number;
  successCount: number;
  alreadyAssignedCount: number;
  failedCount: number;
  messages: string[];
}

/**
 * Dönem filtresi
 * Backend: SemesterFilterDto
 */
export interface SemesterFilter {
  semesterId?: number;
  isCurrent?: boolean;
  academicYear?: string;
  isActive?: boolean;
}
