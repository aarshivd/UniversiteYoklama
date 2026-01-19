// ═══════════════════════════════════════════════════════════════════════════════
// SYSTEM SETTINGS TYPES
// Types for system settings (AlfaAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

export interface GeneralSettings {
  universityName: string;
  academicYear: string;
  semester: 'fall' | 'spring' | 'summer';
  timezone: string;
}

export interface AttendanceSettings {
  theoreticalAbsenceLimit: number;
  practicalAbsenceLimit: number;
  lateGracePeriodMinutes: number;
  autoCloseSessionMinutes: number;
  requireDeviceVerification: boolean;
}

export interface NotificationSettings {
  emailNotifications: boolean;
  absenceWarningThreshold: number;
  sendWeeklyReports: boolean;
  notifyOnNewRegistration: boolean;
}

export type SettingsSection = 'general' | 'attendance' | 'notifications' | 'maintenance';

import { z } from 'zod';

// Validation schemas
export const generalSettingsSchema = z.object({
  universityName: z.string().min(3, 'Üniversite adı en az 3 karakter olmalı').max(100),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/, 'Format: YYYY-YYYY olmalı'),
  semester: z.enum(['fall', 'spring', 'summer']),
  timezone: z.string().min(1, 'Zaman dilimi seçilmeli'),
});

export const attendanceSettingsSchema = z.object({
  theoreticalAbsenceLimit: z.number().min(0).max(100),
  practicalAbsenceLimit: z.number().min(0).max(100),
  lateGracePeriodMinutes: z.number().min(0).max(60),
  autoCloseSessionMinutes: z.number().min(30).max(180),
  requireDeviceVerification: z.boolean(),
});

export const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  absenceWarningThreshold: z.number().min(50).max(100),
  sendWeeklyReports: z.boolean(),
  notifyOnNewRegistration: z.boolean(),
});

export type GeneralSettingsFormData = z.infer<typeof generalSettingsSchema>;
export type AttendanceSettingsFormData = z.infer<typeof attendanceSettingsSchema>;
export type NotificationSettingsFormData = z.infer<typeof notificationSettingsSchema>;
