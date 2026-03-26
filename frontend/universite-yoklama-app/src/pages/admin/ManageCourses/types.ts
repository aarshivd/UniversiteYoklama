// ManageCourses Types
import { z } from 'zod';
import type {
  Course,
  CreateCourseDto,
  UpdateCourseDto,
  CreateSessionTemplateDto,
  SessionTemplate,
  CourseType,
  SessionType,
} from '@/types/course.types';
import type { Teacher } from '@/types/user.types';
import type { Classroom } from '@/types/classroom.types';

// Re-export types
export type {
  Course,
  CreateCourseDto,
  UpdateCourseDto,
  CreateSessionTemplateDto,
  SessionTemplate,
  CourseType,
  SessionType,
  Teacher,
  Classroom,
};

// Days of week
export const DAYS_OF_WEEK = [
  { value: 1, label: 'Pazartesi' },
  { value: 2, label: 'Salı' },
  { value: 3, label: 'Çarşamba' },
  { value: 4, label: 'Perşembe' },
  { value: 5, label: 'Cuma' },
  { value: 6, label: 'Cumartesi' },
  { value: 0, label: 'Pazar' },
];

// Course types
export const COURSE_TYPES = [
  { value: 'Theoretical', label: 'Teorik' },
  { value: 'Practical', label: 'Uygulama' },
  { value: 'Both', label: 'Karma' },
];

// Session types
export const SESSION_TYPES = [
  { value: 'Theoretical', label: 'Teorik' },
  { value: 'Practical', label: 'Uygulama' },
];

// Filter state
export interface CourseFiltersState {
  search: string;
  teacherId: number | null;
  courseType: CourseType | null;
}

// Session template form
export const sessionTemplateSchema = z.object({
  sessionType: z.enum(['Theoretical', 'Practical']),
  dayOfWeek: z.number().min(0).max(6),
  classroomId: z.number().min(1, 'Derslik seçin'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli saat girin (SS:DD)'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli saat girin (SS:DD)'),
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  return endMinutes > startMinutes;
}, {
  message: 'Bitiş zamanı başlangıç zamanından sonra olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const durationMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
  return durationMinutes >= 30;
}, {
  message: 'Oturum süresi en az 30 dakika olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startHour = 0, startMin = 0] = data.startTime.split(':').map(Number);
  const [endHour = 0, endMin = 0] = data.endTime.split(':').map(Number);
  const durationMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
  return durationMinutes <= 240;
}, {
  message: 'Oturum süresi en fazla 4 saat (240 dakika) olabilir',
  path: ['endTime'],
});

// Create course schema
export const createCourseSchema = z.object({
  courseCode: z.string().min(2, 'En az 2 karakter').max(20, 'En fazla 20 karakter'),
  courseName: z.string().min(3, 'En az 3 karakter').max(100, 'En fazla 100 karakter'),
  teacherId: z.number().min(1, 'Öğretmen seçin'),
  sessionTemplates: z.array(sessionTemplateSchema).min(1, 'En az bir oturum şablonu ekleyin'),
  // Sayısal limitler
  theoreticalAbsenceLimit: z.number().min(0).max(500).optional().nullable(),
  practicalAbsenceLimit: z.number().min(0).max(500).optional().nullable(),
  // Yüzdelik limitler
  theoreticalAbsenceLimitPercentage: z.number().min(0).max(100).optional().nullable(),
  practicalAbsenceLimitPercentage: z.number().min(0).max(100).optional().nullable(),
});

export type CreateCourseFormData = z.infer<typeof createCourseSchema>;

// Update course schema
export const updateCourseSchema = createCourseSchema;

export type UpdateCourseFormData = z.infer<typeof updateCourseSchema>;

// Step labels for multi-step modal
export const CREATE_COURSE_STEPS = [
  { id: 0, title: 'Temel Bilgiler', description: 'Ders adı, kodu ve öğretmen' },
  { id: 1, title: 'Oturum Şablonları', description: 'Haftalık ders programı' },
  { id: 2, title: 'Devamsızlık Limitleri', description: 'Limit ayarları ve özet' },
];
