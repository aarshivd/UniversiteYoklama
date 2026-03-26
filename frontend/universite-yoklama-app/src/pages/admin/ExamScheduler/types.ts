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
export const EXAM_TYPE_CONFIG: Record<ExamType, { label: string; color: string; bgClass: string; borderClass: string }> = {
  Midterm: {
    label: 'Vize',
    color: 'mtu-turquoise',
    bgClass: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10',
    borderClass: 'border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30',
  },
  Final: {
    label: 'Final',
    color: 'mtu-navy',
    bgClass: 'bg-mtu-navy-50 dark:bg-mtu-navy-500/10',
    borderClass: 'border-mtu-navy-300 dark:border-mtu-navy-500/30',
  },
  Makeup: {
    label: 'Butunleme',
    color: 'mtu-gold',
    bgClass: 'bg-mtu-gold-50 dark:bg-mtu-gold-500/10',
    borderClass: 'border-mtu-gold-300 dark:border-mtu-gold-500/30',
  },
};
