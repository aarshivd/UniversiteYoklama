import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as signalR from '@microsoft/signalr';
import { attendanceApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { STORAGE_KEYS } from '@/utils/constants';
import type {
  LiveSessionDto,
  SessionStats,
  AttendedStudent,
} from '../types';

interface UseActiveSessionResult {
  session: LiveSessionDto | null;
  stats: SessionStats;

  isLoading: boolean;
  isRefreshingQR: boolean;
  isEnding: boolean;

  error: string | null;

  isPollingPaused: boolean;

  refreshQR: () => Promise<void>;
  toggleAutoRefresh: () => Promise<void>;
  finalizeAttendance: (verifiedStudentIds: number[]) => Promise<void>;
  refetch: () => Promise<void>;
  retryConnection: () => Promise<void>;

  isFullScreenQROpen: boolean;
  setIsFullScreenQROpen: (open: boolean) => void;

  newAttendees: number[];
  clearNewAttendees: () => void;


  lastRefreshAt: number;
}

const POLLING_INTERVAL = 30000;
const SIGNALR_POLLING_INTERVAL = 10000;
const MAX_CONSECUTIVE_FAILURES = 3;

export function useActiveSession(sessionId: number | undefined): UseActiveSessionResult {
  const navigate = useNavigate();

  const [session, setSession] = useState<LiveSessionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingQR, setIsRefreshingQR] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [consecutiveFailures, setConsecutiveFailures] = useState(0);
  const [isPollingPaused, setIsPollingPaused] = useState(false);
  const [isSignalRConnected, setIsSignalRConnected] = useState(false);

  const [isFullScreenQROpen, setIsFullScreenQROpen] = useState(false);

  const [newAttendees, setNewAttendees] = useState<number[]>([]);
  const previousAttendeeIds = useRef<Set<number>>(new Set());

  const [lastRefreshAt, setLastRefreshAt] = useState<number>(Date.now());

  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const hubConnectionRef = useRef<signalR.HubConnection | null>(null);
  const isInitialLoadDone = useRef(false);
  const fetchSessionRef = useRef<((isInitialLoad?: boolean) => Promise<void>) | null>(null);

  const fetchSession = useCallback(async (isInitialLoad = false) => {
    if (!sessionId) return;

    try {
      const result = await attendanceApi.getSessionLive(sessionId);

      if (consecutiveFailures > 0) {
        setConsecutiveFailures(0);
        if (isPollingPaused) {
          setIsPollingPaused(false);
          toast.success('Bağlantı yeniden kuruldu');
        }
      }

      if (result.attendedStudents) {
        const currentIds: Set<number> = new Set(result.attendedStudents.map((s: AttendedStudent) => s.studentId));
        const newIds: number[] = [];

        currentIds.forEach((id: number) => {
          if (!previousAttendeeIds.current.has(id)) {
            newIds.push(id);
          }
        });

        if (newIds.length > 0 && previousAttendeeIds.current.size > 0) {
          setNewAttendees(newIds);
          if (newIds.length === 1) {
            const student = result.attendedStudents.find((s: AttendedStudent) => s.studentId === newIds[0]);
            if (student) {
              toast.success(`${student.fullName} katılım yaptı!`, undefined, 2000);
            }
          } else {
            toast.success(`${newIds.length} yeni katılım!`, undefined, 2000);
          }
        }

        previousAttendeeIds.current = currentIds;
      }

      setSession(result);
      setError(null);
    } catch (err: unknown) {
      console.error('Error fetching session:', err);

      if (isInitialLoad) {
        setError('Oturum verileri alınamadı');
      } else {
        setConsecutiveFailures(prev => {
          const newCount = prev + 1;
          if (newCount >= MAX_CONSECUTIVE_FAILURES && !isPollingPaused) {
            setIsPollingPaused(true);
            toast.error('Bağlantı kesildi. Yeniden bağlanmayı deneyin.');
          }
          return newCount;
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, consecutiveFailures, isPollingPaused]);

  fetchSessionRef.current = fetchSession;

  useEffect(() => {
    if (!sessionId) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/attendance', {
        accessTokenFactory: () =>
          sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
          localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || '',
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connection.onreconnected(async () => {
      setIsSignalRConnected(true);
      try {
        await connection.invoke('JoinSession', sessionId.toString());
        await fetchSessionRef.current?.(false);
      } catch {  }
    });

    connection.onclose(() => {
      setIsSignalRConnected(false);
    });

    connection.on('AttendanceRecorded', () => {
      fetchSessionRef.current?.(false);
    });

    connection.on('QrCodeRefreshed', (payload: {
      sessionId: number;
      newQrCodeData: string;
      newSessionCode: string;
      expiresAt: string;
      refreshedAt: string;
    }) => {
      if (payload.sessionId !== sessionId) return;
      setSession(prev => prev ? {
        ...prev,
        qrCodeData: payload.newQrCodeData,
        sessionCode: payload.newSessionCode,
        qrCodeExpiry: payload.expiresAt,
      } : prev);
      const ts = new Date(payload.refreshedAt).getTime();
      setLastRefreshAt(Number.isNaN(ts) ? Date.now() : ts);
    });

    connection.on('AutoRefreshToggled', (payload: { sessionId: number; enabled: boolean }) => {
      if (payload.sessionId !== sessionId) return;
      setSession(prev => prev ? { ...prev, autoRefreshEnabled: payload.enabled } : prev);
    });

    hubConnectionRef.current = connection;

    connection.start()
      .then(async () => {
        setIsSignalRConnected(true);
        await connection.invoke('JoinSession', sessionId.toString());
      })
      .catch((err) => {
        console.warn('SignalR connection failed, falling back to polling:', err);
        setIsSignalRConnected(false);
      });

    return () => {
      connection.off('AttendanceRecorded');
      connection.off('QrCodeRefreshed');
      connection.off('AutoRefreshToggled');
      connection.stop().catch(() => {  });
      hubConnectionRef.current = null;
      setIsSignalRConnected(false);
    };
  }, [sessionId]);

  useEffect(() => {
    if (!isInitialLoadDone.current) {
      fetchSessionRef.current?.(true);
      isInitialLoadDone.current = true;
    }

    const interval = isSignalRConnected ? POLLING_INTERVAL : SIGNALR_POLLING_INTERVAL;

    pollingRef.current = setInterval(() => {
      if (!isPollingPaused) {
        fetchSessionRef.current?.(false);
      }
    }, interval);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [sessionId, isPollingPaused, isSignalRConnected]);

  const retryConnection = useCallback(async () => {
    setConsecutiveFailures(0);
    setIsPollingPaused(false);
    setIsLoading(true);
    await fetchSession(false);

    if (hubConnectionRef.current?.state === signalR.HubConnectionState.Disconnected) {
      hubConnectionRef.current.start().catch(() => {  });
    }
  }, [fetchSession]);

  const stats = useMemo<SessionStats>(() => {
    if (!session) {
      return {
        totalStudents: 0,
        presentCount: 0,
        absentCount: 0,
        attendanceRate: 0,
        remainingTime: 0,
        isExpired: true,
      };
    }

    const now = Date.now();
    const endTime = new Date(session.qrCodeExpiry).getTime();
    const remainingTime = Math.max(0, Math.floor((endTime - now) / 1000));
    const isExpired = remainingTime <= 0;

    const attendanceRate = session.totalStudents > 0
      ? (session.presentCount / session.totalStudents) * 100
      : 0;

    return {
      totalStudents: session.totalStudents,
      presentCount: session.presentCount,
      absentCount: session.totalStudents - session.presentCount,
      attendanceRate,
      remainingTime,
      isExpired: isExpired && !session.isActive,
    };
  }, [session]);

  const refreshQR = useCallback(async (silent: boolean = false) => {
    if (!sessionId) return;

    try {
      setIsRefreshingQR(true);
      const result = await attendanceApi.refreshQrSimple(sessionId);

      if (result.success && result.newQrCodeData) {
        setSession(prev => prev ? {
          ...prev,
          qrCodeData: result.newQrCodeData!,
          qrCodeExpiry: result.expiresAt ?? prev.qrCodeExpiry,
          sessionCode: result.newSessionCode ?? prev.sessionCode,
        } : null);
        setLastRefreshAt(Date.now());
      }

      if (!silent && !result.cooldownSkipped) {
        toast.success('QR kod yenilendi');
      }
    } catch (err: unknown) {
      console.error('Error refreshing QR:', err);
      if (!silent) {
        toast.error('QR kod yenilenemedi');
      }
    } finally {
      setIsRefreshingQR(false);
    }
  }, [sessionId]);

  const toggleAutoRefresh = useCallback(async () => {
    if (!sessionId || !session) return;
    const next = !session.autoRefreshEnabled;
    setSession(prev => prev ? { ...prev, autoRefreshEnabled: next } : prev);
    try {
      await attendanceApi.setAutoRefresh(sessionId, next);
      toast.success(next
        ? 'Otomatik yenileme aktif (5 sn)'
        : 'Otomatik yenileme pasif');
    } catch (err) {
      setSession(prev => prev ? { ...prev, autoRefreshEnabled: !next } : prev);
      console.error('toggleAutoRefresh error:', err);
      toast.error('Otomatik yenileme değiştirilemedi');
    }
  }, [sessionId, session?.autoRefreshEnabled]);

  useEffect(() => {
    if (!session?.autoRefreshEnabled || !session.isActive || isPollingPaused) return;
    const id = setInterval(() => {
      refreshQR(true);
    }, 10000);
    return () => clearInterval(id);
  }, [session?.autoRefreshEnabled, session?.isActive, isPollingPaused, refreshQR]);

  const finalizeAttendance = useCallback(async (verifiedStudentIds: number[]) => {
    if (!sessionId) return;

    try {
      setIsEnding(true);

      if (hubConnectionRef.current?.state === signalR.HubConnectionState.Connected) {
        await hubConnectionRef.current.invoke('LeaveSession', sessionId.toString()).catch(() => {  });
      }

      const result = await attendanceApi.finalizeSession(sessionId, { verifiedStudentIds });

      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }

      toast.success(
        `Yoklama sonuçlandırıldı. ${result?.verifiedCount ?? 0} katılım onaylandı.`
      );

      navigate('/teacher/sessions');
    } catch (err: unknown) {
      console.error('Error finalizing attendance:', err);
      const axiosErr = err as any;
      const msg = axiosErr?.response?.data?.error || axiosErr?.response?.data?.message || 'Yoklama sonuçlandırılamadı';
      toast.error(msg);
    } finally {
      setIsEnding(false);
    }
  }, [sessionId, navigate]);

  const clearNewAttendees = useCallback(() => {
    setNewAttendees([]);
  }, []);

  return {
    session,
    stats,
    isLoading,
    isRefreshingQR,
    isEnding,
    error,
    isPollingPaused,
    refreshQR: () => refreshQR(false),
    toggleAutoRefresh,
    finalizeAttendance,
    refetch: fetchSession,
    retryConnection,
    isFullScreenQROpen,
    setIsFullScreenQROpen,
    newAttendees,
    clearNewAttendees,
    lastRefreshAt,
  };
}

