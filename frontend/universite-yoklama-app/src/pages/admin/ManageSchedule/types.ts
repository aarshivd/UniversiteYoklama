import { z } from 'zod';
import type { SessionType } from '@/types/course.types';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE SCHEDULE TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Takvim oturumu
 */
export interface CalendarSession {
  id: string;
  templateId?: number;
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
  notes: z.string().optional(),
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
export const SESSION_TYPE_COLORS = {
  Theoretical: {
    bg: 'bg-blue-500/20',
    border: 'border-blue-500/50',
    text: 'text-blue-400',
  },
  Practical: {
    bg: 'bg-orange-500/20',
    border: 'border-orange-500/50',
    text: 'text-orange-400',
  },
};

/**
 * Oturum tipi etiketleri
 */
export const SESSION_TYPE_LABELS = {
  Theoretical: 'Teorik',
  Practical: 'Uygulama',
};
