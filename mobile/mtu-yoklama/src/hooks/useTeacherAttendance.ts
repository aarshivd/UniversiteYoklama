import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherAttendanceApi } from '@services/api/teacherAttendanceApi';
import { attendanceApi } from '@services/api/attendanceApi';
import {
  joinAttendanceSession,
  leaveAttendanceSession,
  onQrCodeRefreshed,
  onAutoRefreshToggled,
  onAttendanceRecorded,
} from '@services/signalr/attendanceHub';
import type {
  StartAttendanceDto,
  StartExamAttendanceDto,
  FinalizeAttendanceDto,
  LiveSessionData,
} from '@/types/teacher.types';

// QR otomatik yenileme aralığı (web ile aynı)
const AUTO_REFRESH_INTERVAL_MS = 5000;

export function useUpcomingSessions() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['upcoming-sessions', user?.id],
    queryFn: () => teacherAttendanceApi.getUpcomingSessions(),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 30_000,
    refetchInterval: 30_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['upcoming-sessions', user?.id] });

  return {
    sessions: query.data ?? [],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}

export function useUpcomingExams() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['upcoming-exams', user?.id],
    queryFn: () => teacherAttendanceApi.getUpcomingExams(),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['upcoming-exams', user?.id] });

  return {
    exams: query.data ?? [],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}

export function useLiveSession(sessionId: number | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['live-session', sessionId],
    queryFn: () => teacherAttendanceApi.getSessionLive(sessionId!),
    enabled: !!sessionId,
    staleTime: 0,
    refetchInterval: 5_000,
    gcTime: 0,
  });

  // SignalR — session grubuna join ol, QR refresh + auto-refresh toggle event'lerini dinle
  // Web/mobile tam senkron: bir cihazdan değişiklik diğerinde anında yansır.
  useEffect(() => {
    if (!sessionId) return;

    let mounted = true;
    let unsubQr: (() => void) | undefined;
    let unsubToggle: (() => void) | undefined;
    let unsubAttendance: (() => void) | undefined;

    (async () => {
      try {
        await joinAttendanceSession(sessionId);
        if (!mounted) return;

        // Yeni QR geldi → cache'i güncelle, UI anında reactive olur
        unsubQr = onQrCodeRefreshed((payload) => {
          if (payload.sessionId !== sessionId) return;
          queryClient.setQueryData<LiveSessionData>(['live-session', sessionId], (old) => {
            if (!old) return old;
            return {
              ...old,
              qrCodeData: payload.newQrCodeData,
              sessionCode: payload.newSessionCode,
            };
          });
        });

        // Auto-refresh state değişti → cache'i güncelle
        unsubToggle = onAutoRefreshToggled((payload) => {
          if (payload.sessionId !== sessionId) return;
          queryClient.setQueryData<LiveSessionData>(['live-session', sessionId], (old) => {
            if (!old) return old;
            return { ...old, autoRefreshEnabled: payload.enabled };
          });
        });

        // Yoklama kaydı eklendi → live data'yı zorla yenile
        unsubAttendance = onAttendanceRecorded((payload) => {
          if (payload.sessionId !== sessionId) return;
          queryClient.invalidateQueries({ queryKey: ['live-session', sessionId] });
        });
      } catch (err) {
        // SignalR bağlantı hatası — polling fallback (5sn) zaten devrede
        if (__DEV__) console.warn('[useLiveSession] SignalR connect failed:', err);
      }
    })();

    return () => {
      mounted = false;
      unsubQr?.();
      unsubToggle?.();
      unsubAttendance?.();
      leaveAttendanceSession(sessionId);
    };
  }, [sessionId, queryClient]);

  return {
    liveData: query.data ?? null,
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * QR otomatik yenileme toggle. Backend'e POST + SignalR ile diğer cihazlara broadcast.
 */
export function useSetAutoRefresh(sessionId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (enabled: boolean) => teacherAttendanceApi.setAutoRefresh(sessionId!, enabled),
    onSuccess: (_, enabled) => {
      // Optimistic — SignalR event de aynı anda gelir, dupliacate olsa da idempotent
      queryClient.setQueryData<LiveSessionData>(['live-session', sessionId], (old) => {
        if (!old) return old;
        return { ...old, autoRefreshEnabled: enabled };
      });
    },
  });
}

/**
 * Auto-refresh interval: liveData.autoRefreshEnabled true iken 5 saniyede bir refreshQr çağırır.
 * Backend'de cooldown (4sn) sayesinde çoklu cihaz çakışsa bile sadece 1 gerçek refresh olur.
 */
export function useAutoRefreshQrTimer(sessionId: number | null, enabled: boolean, isActive: boolean) {
  const refreshMutation = useRefreshQr(sessionId);

  useEffect(() => {
    if (!sessionId || !enabled || !isActive) return;
    const id = setInterval(() => {
      refreshMutation.mutate();
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, enabled, isActive]);
}

export function useStartSession() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: StartAttendanceDto) => teacherAttendanceApi.startFromTemplate(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard', user?.id] });
    },
  });
}

export function useStartBlockSession() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: { sessionTemplateIds: number[]; durationMinutes: number }) =>
      attendanceApi.startBlock(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard', user?.id] });
    },
  });
}

export function useStartExamSession() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: StartExamAttendanceDto) => teacherAttendanceApi.startExamSession(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard', user?.id] });
    },
  });
}

export function useRefreshQr(sessionId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => teacherAttendanceApi.refreshQr(sessionId!),
    onSuccess: (result) => {
      // Backend response: hem yeni format (newQrCodeData/newSessionCode) hem eski format (qrCodeData/sessionCode) destekler
      const newQr = result.newQrCodeData ?? result.qrCodeData;
      const newCode = result.newSessionCode ?? result.sessionCode;
      if (!newQr || !newCode) return;
      queryClient.setQueryData<LiveSessionData>(['live-session', sessionId], (old) => {
        if (!old) return old;
        return { ...old, qrCodeData: newQr, sessionCode: newCode };
      });
    },
  });
}

export function useFinalizeSession() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, dto }: { sessionId: number; dto: FinalizeAttendanceDto }) =>
      teacherAttendanceApi.finalizeSession(sessionId, dto),
    onSuccess: (_data, { sessionId }) => {
      // Live session'ı tamamen temizle (artık aktif değil)
      queryClient.removeQueries({ queryKey: ['live-session', sessionId] });
      // Tüm bağımlı query'leri zorla yenile (stale time'ı baypass et)
      queryClient.invalidateQueries({ queryKey: ['session-history', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['teacher-courses', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['teacher-reports', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['risk-summary', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['course-sessions-report'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['session-attendance-report', sessionId], refetchType: 'all' });
    },
  });
}

export function useEndSession() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: number) => teacherAttendanceApi.endSession(sessionId),
    onSuccess: (_data, sessionId) => {
      queryClient.removeQueries({ queryKey: ['live-session', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard', user?.id], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['session-history', user?.id], refetchType: 'all' });
    },
  });
}
