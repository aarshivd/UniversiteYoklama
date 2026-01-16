// StartSession Page Types
import { z } from 'zod';
import type { Course, SessionTemplate } from '@/types/course.types';
import type { Classroom } from '@/types/classroom.types';

// Re-export for convenience
export type { Course, SessionTemplate, Classroom };

// Session type enum
export type SessionType = 'Theoretical' | 'Practical';

// Form validation schema
export const startSessionSchema = z.object({
  courseId: z.number({
    required_error: 'Ders seçimi zorunludur',
    invalid_type_error: 'Geçerli bir ders seçiniz',
  }),
  classroomId: z.number({
    required_error: 'Derslik seçimi zorunludur',
    invalid_type_error: 'Geçerli bir derslik seçiniz',
  }),
  sessionType: z.enum(['Theoretical', 'Practical'], {
    required_error: 'Oturum tipi seçimi zorunludur',
  }),
  validityDuration: z
    .number()
    .min(5, 'Minimum süre 5 dakikadır')
    .max(120, 'Maksimum süre 120 dakikadır')
    .default(45),
  qrRefreshInterval: z
    .number()
    .min(30, 'Minimum yenileme süresi 30 saniyedir')
    .max(300, 'Maksimum yenileme süresi 300 saniyedir')
    .default(60),
  locationRequired: z.boolean().default(true),
  maxDistance: z
    .number()
    .min(10, 'Minimum mesafe 10 metredir')
    .max(500, 'Maksimum mesafe 500 metredir')
    .default(100),
});

export type StartSessionFormData = z.infer<typeof startSessionSchema>;

// Default form values
export const defaultFormValues: StartSessionFormData = {
  courseId: 0,
  classroomId: 0,
  sessionType: 'Theoretical',
  validityDuration: 45,
  qrRefreshInterval: 60,
  locationRequired: true,
  maxDistance: 100,
};

// Quick duration presets
export const durationPresets = [
  { label: '15 dk', value: 15 },
  { label: '30 dk', value: 30 },
  { label: '45 dk', value: 45 },
  { label: '60 dk', value: 60 },
  { label: '90 dk', value: 90 },
  { label: '120 dk', value: 120 },
];

// Session type config
export interface SessionTypeConfig {
  label: string;
  description: string;
  icon: 'book' | 'beaker';
  color: string;
  bgColor: string;
  borderColor: string;
}

export const sessionTypeConfig: Record<SessionType, SessionTypeConfig> = {
  Theoretical: {
    label: 'Teorik',
    description: 'Teorik ders oturumu',
    icon: 'book',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    borderColor: 'border-blue-500/30',
  },
  Practical: {
    label: 'Uygulama',
    description: 'Laboratuvar veya uygulama oturumu',
    icon: 'beaker',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
    borderColor: 'border-purple-500/30',
  },
};

// Course with today's schedule info
export interface CourseWithSchedule extends Course {
  todaySession?: SessionTemplate;
  isToday: boolean;
}

// Start session response
export interface StartSessionResponse {
  sessionId: number;
  qrCode: string;
  sessionCode: string;
  expiresAt: string;
}
