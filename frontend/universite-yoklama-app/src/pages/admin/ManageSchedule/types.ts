import { z } from 'zod';
import type { SessionType } from '@/types/course.types';
import type { ExamType } from '@/types/exam.types';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE SCHEDULE TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Takvim oturumu
 */
export interface CalendarSession {
  id: string;
  templateId?: number;
  singleSessionId?: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherId?: number;
  teacherName?: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
  isOneTime?: boolean;
  date?: string; // For single sessions: YYYY-MM-DD
  notes?: string;
  hasOverride?: boolean;
  overrideId?: number;
  isCancelled?: boolean;
  isExam?: boolean;
  examSessionId?: number;
  examType?: ExamType;
  examTypeName?: string;
}

/**
 * Takvim hücresi
 */
export interface CalendarCell {
  dayOfWeek: number;
  hour: number;
  sessions: CalendarSession[];
}

/**
 * Program filtreleri
 */
export interface ScheduleFilters {
  courseId?: number;
  teacherId?: number;
  classroomId?: number;
  sessionType?: SessionType;
}

/**
 * Oturum şablonu form verisi
 */
export interface SessionTemplateFormData {
  courseId: number;
  classroomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
}

/**
 * Tek seferlik oturum form verisi
 */
export interface SingleSessionFormData {
  courseId: number;
  classroomId: number;
  date: string;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
  teacherId?: number;
  notes?: string;
}

/**
 * Çakışma bilgisi
 */
export interface ConflictInfo {
  hasConflict: boolean;
  conflictingSession?: {
    courseName: string;
    teacherName: string;
    startTime: string;
    endTime: string;
    classroomName?: string;
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Oturum şablonu şeması
 */
export const sessionTemplateSchema = z.object({
  courseId: z.number().min(1, 'Ders seçilmelidir'),
  classroomId: z.number().min(1, 'Derslik seçilmelidir'),
  dayOfWeek: z.number().min(0).max(6, 'Gün seçilmelidir'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli bir saat giriniz'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli bir saat giriniz'),
  sessionType: z.enum(['Theoretical', 'Practical']),
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  return (endHour * 60 + endMin) > (startHour * 60 + startMin);
}, {
  message: 'Bitiş zamanı başlangıç zamanından sonra olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
  return duration >= 30;
}, {
  message: 'Oturum süresi en az 30 dakika olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
  return duration <= 240;
}, {
  message: 'Oturum süresi en fazla 4 saat (240 dakika) olabilir',
  path: ['endTime'],
});

/**
 * Tek seferlik oturum şeması
 */
export const singleSessionSchema = z.object({
  courseId: z.number().min(1, 'Ders seçilmelidir'),
  classroomId: z.number().min(1, 'Derslik seçilmelidir'),
  date: z.string().min(1, 'Tarih seçilmelidir'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli bir saat giriniz'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli bir saat giriniz'),
  sessionType: z.enum(['Theoretical', 'Practical']),
  teacherId: z.number().optional(),
  notes: z.string().optional(),
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  return (endHour * 60 + endMin) > (startHour * 60 + startMin);
}, {
  message: 'Bitiş zamanı başlangıç zamanından sonra olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
  return duration >= 30;
}, {
  message: 'Oturum süresi en az 30 dakika olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
  return duration <= 240;
}, {
  message: 'Oturum süresi en fazla 4 saat (240 dakika) olabilir',
  path: ['endTime'],
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Haftanın günleri (Backend ile uyumlu: 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi)
 */
export const DAYS_OF_WEEK = [
  { value: 1, label: 'Pazartesi', shortLabel: 'Pzt' },
  { value: 2, label: 'Salı', shortLabel: 'Sal' },
  { value: 3, label: 'Çarşamba', shortLabel: 'Çar' },
  { value: 4, label: 'Perşembe', shortLabel: 'Per' },
  { value: 5, label: 'Cuma', shortLabel: 'Cum' },
  { value: 6, label: 'Cumartesi', shortLabel: 'Cmt' },
  { value: 0, label: 'Pazar', shortLabel: 'Paz' },
];

/**
 * Ders saatleri (08:00 - 20:00)
 */
export const TIME_SLOTS = Array.from({ length: 13 }, (_, i) => {
  const hour = i + 8;
  return {
    hour,
    label: `${hour.toString().padStart(2, '0')}:00`,
  };
});

/**
 * Oturum tipi renkleri
 */
export const SESSION_TYPE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  Theoretical: {
    bg: 'bg-mtu-turquoise-200/80 dark:bg-blue-500/25 shadow-sm shadow-mtu-turquoise-200/30 dark:shadow-blue-500/10',
    border: 'border-mtu-turquoise-400/60 dark:border-blue-400/50',
    text: 'text-mtu-turquoise-800 dark:text-blue-300',
  },
  Practical: {
    bg: 'bg-mtu-orange-200/80 dark:bg-orange-500/25 shadow-sm shadow-mtu-orange-200/30 dark:shadow-orange-500/10',
    border: 'border-mtu-orange-400/60 dark:border-orange-400/50',
    text: 'text-mtu-orange-800 dark:text-orange-300',
  },
  Exam: {
    bg: 'bg-red-200/80 dark:bg-red-500/25 shadow-sm shadow-red-200/30 dark:shadow-red-500/10',
    border: 'border-red-400/60 dark:border-red-400/50',
    text: 'text-red-800 dark:text-red-300',
  },
};

/**
 * Oturum tipi etiketleri
 */
export const SESSION_TYPE_LABELS: Record<string, string> = {
  Theoretical: 'Teorik',
  Practical: 'Uygulama',
  Exam: 'Sınav',
};
