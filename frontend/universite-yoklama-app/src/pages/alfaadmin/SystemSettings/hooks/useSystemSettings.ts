import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import type { GeneralSettings, AttendanceSettings, NotificationSettings } from '../types';

export function useSystemSettings() {
  const queryClient = useQueryClient();
  // Track unsaved changes across settings sections
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  // API instance reference for future API integration
  const _api = alfaAdminApi;

  // Fetch settings
  const { data: settings, isLoading, refetch } = useQuery({
    queryKey: ['alfaadmin', 'system-settings'],
    queryFn: async () => {
      // Mock data - TODO: Replace with API call
      return {
        general: {
          universityName: 'Malatya Turgut Özal Üniversitesi',
          academicYear: '2024-2025',
          semester: 'fall' as const,
          timezone: 'Europe/Istanbul',
        },
        attendance: {
          theoreticalAbsenceLimit: 30,
          practicalAbsenceLimit: 20,
          lateGracePeriodMinutes: 15,
          autoCloseSessionMinutes: 90,
          requireDeviceVerification: true,
        },
        notifications: {
          emailNotifications: true,
          absenceWarningThreshold: 70,
          sendWeeklyReports: true,
          notifyOnNewRegistration: true,
        },
      };
    },
  });

  // Save general settings
  const saveGeneralMutation = useMutation({
    mutationFn: async (data: GeneralSettings) => {
      setHasUnsavedChanges(true);
      // Mock delay - will be replaced with _api.updateGeneralSettings(data) when backend is ready
      await new Promise(resolve => setTimeout(resolve, 1000));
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
      await new Promise(resolve => setTimeout(resolve, 1000));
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
      await new Promise(resolve => setTimeout(resolve, 1000));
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

  // Maintenance operations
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
    hasUnsavedChanges,
    apiInstance: _api,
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
