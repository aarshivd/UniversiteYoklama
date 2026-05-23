import type { Course } from '@/types/course.types';
import type { Student } from '@/types/user.types';

export type { Course, Student };

export interface CourseStudent {
  studentId: number;
  studentNumber: string;
  fullName: string;
  email?: string;
  departmentName?: string;
  totalSessions: number;
  attendedSessions: number;
  absenceCount: number;
  attendanceRate: number;
  theoreticalAbsences: number;
  practicalAbsences: number;
  status: StudentAttendanceStatus;
  isAtRisk: boolean;
  lastAttendance?: string;
  profilePhotoUpdatedAt?: string | null;
}

export type StudentAttendanceStatus = 'Excellent' | 'Good' | 'Warning' | 'Critical';

export interface StudentFilters {
  search: string;
  status: 'all' | StudentAttendanceStatus;
  sortBy: 'name' | 'studentNumber' | 'attendanceRate' | 'absenceCount';
  sortOrder: 'asc' | 'desc';
}

export const defaultFilters: StudentFilters = {
  search: '',
  status: 'all',
  sortBy: 'name',
  sortOrder: 'asc',
};

export interface StudentStatsSummary {
  totalStudents: number;
  excellent: number;
  good: number;
  warning: number;
  critical: number;
  averageAttendanceRate: number;
}

export interface StudentAttendanceRecord {
  sessionId: number;
  sessionDate: string;
  sessionType: 'Theoretical' | 'Practical';
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
  attendanceTime?: string;
}

export interface StudentDetail extends CourseStudent {
  attendanceHistory: StudentAttendanceRecord[];
}

export interface StatusConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
}

export const statusConfig: Record<StudentAttendanceStatus, StatusConfig> = {
  Excellent: {
    label: 'Mükemmel',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
    description: '%90 ve üzeri katılım',
  },
  Good: {
    label: 'İyi',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    borderColor: 'border-blue-500/30',
    description: '%70-89 katılım',
  },
  Warning: {
    label: 'Uyarı',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
    borderColor: 'border-amber-500/30',
    description: '%50-69 katılım',
  },
  Critical: {
    label: 'Kritik',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
    description: '%50 altı katılım',
  },
};

export function getStatusFromRate(rate: number): StudentAttendanceStatus {
  if (rate >= 90) return 'Excellent';
  if (rate >= 70) return 'Good';
  if (rate >= 50) return 'Warning';
  return 'Critical';
}

