// =========================================================================
// EXAM SCHEDULER TYPES
// =========================================================================

import type { ExamType, ExamSession, CourseExamStatus, ExamBatchValidationResult } from '@/types/exam.types';
export type { ExamType, ExamSession, CourseExamStatus };
export type { Teacher } from '@/types/user.types';
export type { Classroom } from '@/types/classroom.types';

// --- Draft Exam for DnD ---
export interface DraftExam {
  tempId: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherId?: number;
  teacherName?: string;
  classroomId?: number;
  classroomName?: string;
  buildingName?: string;
  startDateTime?: string;
  endDateTime?: string;
  notes?: string;
  isScheduled: boolean;
  originalExamId?: number;
}

// --- DnD Scheduled Exam (on calendar) ---
export interface ScheduledExam extends DraftExam {
  classroomId: number;
  classroomName: string;
  buildingName: string;
  startDateTime: string;
  endDateTime: string;
  isScheduled: true;
  isLocked?: boolean;
}

// --- DnD Conflict ---
export interface ExamLocalConflict {
  type: 'teacher' | 'classroom';
  exam1Id: string;
  exam2Id: string;
  message: string;
}

// --- Planner State ---
export interface ExamPlannerState {
  targetSemesterId: number | null;
  activeExamType: ExamType;
  courseExamStatuses: CourseExamStatus[];
  draftExams: DraftExam[];
  scheduledExams: ScheduledExam[];
  conflicts: ExamLocalConflict[];
  validationResult: ExamBatchValidationResult | null;
  isValidating: boolean;
  isApplying: boolean;
  isDirty: boolean;
}

// --- Exam Date Range from Semester ---
export interface ExamDateRange {
  startDate: string;
  endDate: string;
}

// --- Exam Type Config ---
export const EXAM_TYPE_CONFIG: Record<ExamType, { label: string; color: string; bgClass: string; borderClass: string; textClass: string }> = {
  Midterm: {
    label: 'Vize',
    color: 'mtu-turquoise',
    bgClass: 'bg-gradient-to-br from-mtu-turquoise-50 to-mtu-turquoise-100/40 dark:from-mtu-turquoise-500/10 dark:to-mtu-turquoise-900/30',
    borderClass: 'border-l-4 border-l-mtu-turquoise-500 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30',
    textClass: 'text-mtu-turquoise-800 dark:text-mtu-turquoise-300',
  },
  Final: {
    label: 'Final',
    color: 'mtu-navy',
    bgClass: 'bg-gradient-to-br from-mtu-navy-50 to-mtu-navy-100/40 dark:from-mtu-navy-500/10 dark:to-mtu-navy-900/30',
    borderClass: 'border-l-4 border-l-mtu-navy-500 border-mtu-navy-200/50 dark:border-mtu-navy-500/30',
    textClass: 'text-mtu-navy-800 dark:text-mtu-navy-300',
  },
  Makeup: {
    label: 'Bütünleme',
    color: 'mtu-gold',
    bgClass: 'bg-gradient-to-br from-mtu-gold-50 to-mtu-gold-100/40 dark:from-mtu-gold-500/10 dark:to-mtu-gold-900/30',
    borderClass: 'border-l-4 border-l-mtu-gold-500 border-mtu-gold-200/50 dark:border-mtu-gold-500/30',
    textClass: 'text-mtu-gold-800 dark:text-mtu-gold-300',
  },
};
