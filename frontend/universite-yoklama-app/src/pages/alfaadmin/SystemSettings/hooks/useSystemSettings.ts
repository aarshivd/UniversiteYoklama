import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { systemSettingsApi } from '@/services/api';
import type { TimezoneOption } from '@/services/api/systemSettingsApi';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import type { GeneralSettings, AttendanceSettings, NotificationSettings } from '../types';

// DB'deki key-value yapısını frontend settings yapısına dönüştür
function mapToSettings(raw: Record<string, string>) {
  return {
    general: {
      universityName: raw['universityName'] ?? 'Malatya Turgut Özal Üniversitesi',
      academicYear: raw['academicYear'] ?? '2024-2025',
      semester: (raw['semester'] ?? 'fall') as 'fall' | 'spring' | 'summer',
      timezone: raw['timezone'] ?? 'Turkey Standard Time',
    },
    attendance: {
      theoreticalAbsenceLimit: Number(raw['theoreticalAbsenceLimit'] ?? 30),
      practicalAbsenceLimit: Number(raw['practicalAbsenceLimit'] ?? 20),
      lateGracePeriodMinutes: Number(raw['lateGracePeriodMinutes'] ?? 15),
      autoCloseSessionMinutes: Number(raw['autoCloseSessionMinutes'] ?? 90),
      requireDeviceVerification: raw['requireDeviceVerification'] === 'true',
    },
    notifications: {
      emailNotifications: raw['emailNotifications'] !== 'false',
      absenceWarningThreshold: Number(raw['absenceWarningThreshold'] ?? 70),
      sendWeeklyReports: raw['sendWeeklyReports'] !== 'false',
      notifyOnNewRegistration: raw['notifyOnNewRegistration'] !== 'false',
    },
  };
}

// Frontend settings yapısını DB key-value'ya dönüştür
function flattenSettings<T extends object>(data: T): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    result[key] = String(value);
  }
  return result;
}

export function useSystemSettings() {
  const queryClient = useQueryClient();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Fetch settings from API
  const { data: settings, isLoading, refetch } = useQuery({
    queryKey: ['alfaadmin', 'system-settings'],
    queryFn: async () => {
      try {
        const raw = await systemSettingsApi.getSettings();
        return mapToSettings(raw);
      } catch {
        // Fallback to defaults if API fails
        return mapToSettings({});
      }
    },
  });

  // Fetch timezone list
  const { data: timezones } = useQuery<TimezoneOption[]>({
    queryKey: ['system-settings', 'timezones'],
    queryFn: () => systemSettingsApi.getTimezones(),
    staleTime: Infinity,
  });

  // Save general settings
  const saveGeneralMutation = useMutation({
    mutationFn: async (data: GeneralSettings) => {
      setHasUnsavedChanges(true);
      await systemSettingsApi.updateSettings(flattenSettings(data as unknown as Record<string, unknown>));
      return data;
    },
    onSuccess: () => {
      setHasUnsavedChanges(false);
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'system-settings'] });
      toast.success('Genel ayarlar kaydedildi');
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Genel ayarlar kaydedilemedi' });
    },
  });

  // Save attendance settings
  const saveAttendanceMutation = useMutation({
    mutationFn: async (data: AttendanceSettings) => {
      await systemSettingsApi.updateSettings(flattenSettings(data as unknown as Record<string, unknown>));
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'system-settings'] });
      toast.success('Yoklama ayarları kaydedildi');
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Yoklama ayarları kaydedilemedi' });
    },
  });

  // Save notification settings
  const saveNotificationMutation = useMutation({
    mutationFn: async (data: NotificationSettings) => {
      await systemSettingsApi.updateSettings(flattenSettings(data as unknown as Record<string, unknown>));
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'system-settings'] });
      toast.success('Bildirim ayarları kaydedildi');
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Bildirim ayarları kaydedilemedi' });
    },
  });

  // Maintenance operations (mock for now)
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
    },
    onSuccess: () => toast.success('Önbellek temizlendi'),
    onError: (error) => handleApiError(error, { defaultMessage: 'Önbellek temizlenemedi' }),
  });

  const backupDatabaseMutation = useMutation({
    mutationFn: async () => {
      await new Promise(resolve => setTimeout(resolve, 2000));
    },
    onSuccess: () => toast.success('Yedekleme başlatıldı'),
    onError: (error) => handleApiError(error, { defaultMessage: 'Yedekleme başlatılamadı' }),
  });

  return {
    settings,
    isLoading,
    refetch,
    timezones: timezones ?? [],
    hasUnsavedChanges,
    saveGeneralSettings: saveGeneralMutation.mutate,
    saveAttendanceSettings: saveAttendanceMutation.mutate,
    saveNotificationSettings: saveNotificationMutation.mutate,
    clearCache: clearCacheMutation.mutate,
    backupDatabase: backupDatabaseMutation.mutate,
    isSavingGeneral: saveGeneralMutation.isPending,
    isSavingAttendance: saveAttendanceMutation.isPending,
    isSavingNotification: saveNotificationMutation.isPending,
    isClearingCache: clearCacheMutation.isPending,
    isBackingUp: backupDatabaseMutation.isPending,
  };
}
