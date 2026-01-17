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
