// MyCourses Page Types

export type CourseStatus = 'Excellent' | 'Good' | 'Warning' | 'Critical';
export type FilterStatus = 'all' | 'active' | 'at-risk';

// Shared status config for consistent styling across components
export const STATUS_CONFIG = {
  Excellent: { label: 'Mükemmel', variant: 'success' as const, bgClass: 'bg-emerald-500/10 border-emerald-500/30', color: 'text-emerald-400' },
  Good: { label: 'İyi', variant: 'info' as const, bgClass: 'bg-blue-500/10 border-blue-500/30', color: 'text-blue-400' },
  Warning: { label: 'Dikkat', variant: 'warning' as const, bgClass: 'bg-amber-500/10 border-amber-500/30', color: 'text-amber-400' },
  Critical: { label: 'Kritik', variant: 'error' as const, bgClass: 'bg-red-500/10 border-red-500/30', color: 'text-red-400' },
} as const;

export interface StudentCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherId: number;
  teacherName: string;
  departmentName?: string;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  attendanceRate: number;
  status: CourseStatus;
  theoreticalAbsenceLimit: number | null;
  practicalAbsenceLimit: number | null;
  theoreticalAbsences: number;
  practicalAbsences: number;
  schedule?: CourseScheduleItem[];
}

export interface CourseScheduleItem {
  dayOfWeek: number;
  dayName: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  sessionType: string;
}
