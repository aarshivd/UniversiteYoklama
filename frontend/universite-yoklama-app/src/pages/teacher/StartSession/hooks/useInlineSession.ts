import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { attendanceApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type {
  LiveSessionDto,
  SessionStats,
  AttendedStudent,
} from '../../ActiveSession/types';

interface UseInlineSessionResult {
  session: LiveSessionDto | null;
  stats: SessionStats;
  isLoading: boolean;
  isRefreshingQR: boolean;
  isEnding: boolean;
  error: string | null;

  refreshQR: () => Promise<void>;
  finalizeAttendance: (verifiedStudentIds: number[]) => Promise<void>;

  isFullScreenQROpen: boolean;
  setIsFullScreenQROpen: (open: boolean) => void;

  newAttendees: number[];
  clearNewAttendees: () => void;
}

const POLLING_INTERVAL = 5000;

export function useInlineSession(sessionId: number | undefined): UseInlineSessionResult {
  const queryClient = useQueryClient();

  const [session, setSession] = useState<LiveSessionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingQR, setIsRefreshingQR] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isFullScreenQROpen, setIsFullScreenQROpen] = useState(false);

  const [newAttendees, setNewAttendees] = useState<number[]>([]);
  const previousAttendeeIds = useRef<Set<number>>(new Set());

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isInitialLoadDone = useRef(false);
  const fetchSessionRef = useRef<((isInitialLoad?: boolean) => Promise<void>) | null>(null);

  const fetchSession = useCallback(async (isInitialLoad = false) => {
    if (!sessionId) return;

    try {
      const result = await attendanceApi.getSessionLive(sessionId);

      // Track new attendees
      if (result.attendedStudents) {
        const currentIds = new Set<number>(
          result.attendedStudents.map((s: AttendedStudent) => s.studentId)
        );
        const newIds: number[] = [];

        currentIds.forEach((id: number) => {
          if (!previousAttendeeIds.current.has(id)) {
            newIds.push(id);
          }
        });

        if (newIds.length > 0 && previousAttendeeIds.current.size > 0) {
          setNewAttendees(newIds);
          if (newIds.length === 1) {
            const student = result.attendedStudents.find(
              (s: AttendedStudent) => s.studentId === newIds[0]
            );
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
    } catch (err) {
      console.error('Error fetching inline session:', err);
      if (isInitialLoad) {
        setError('Oturum verileri alınamadı');
      }
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  fetchSessionRef.current = fetchSession;

  // Polling
  useEffect(() => {
    if (!sessionId) return;

    if (!isInitialLoadDone.current) {
      fetchSessionRef.current?.(true);
      isInitialLoadDone.current = true;
    }

    pollingRef.current = setInterval(() => {
      fetchSessionRef.current?.(false);
    }, POLLING_INTERVAL);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [sessionId]);

  // Reset when sessionId changes
  useEffect(() => {
    if (!sessionId) {
      setSession(null);
      setIsLoading(false);
      setError(null);
      isInitialLoadDone.current = false;
      previousAttendeeIds.current = new Set();
    }
  }, [sessionId]);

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

    const attendanceRate = session.totalStudents > 0
      ? (session.presentCount / session.totalStudents) * 100
      : 0;

    return {
      totalStudents: session.totalStudents,
      presentCount: session.presentCount,
      absentCount: session.totalStudents - session.presentCount,
      attendanceRate,
      remainingTime,
      isExpired: remainingTime <= 0 && !session.isActive,
    };
  }, [session]);

  const refreshQR = useCallback(async () => {
    if (!sessionId) return;

    try {
      setIsRefreshingQR(true);
      const result = await attendanceApi.refreshQrCode(sessionId);

      setSession(prev => prev ? {
        ...prev,
        qrCodeData: result.qrCodeData,
        qrCodeExpiry: result.qrCodeExpiry,
      } : null);

      toast.success('QR kod yenilendi');
    } catch (err) {
      console.error('Error refreshing QR:', err);
      toast.error('QR kod yenilenemedi');
    } finally {
      setIsRefreshingQR(false);
    }
  }, [sessionId]);

  // Finalize attendance (teacher verification)
  const finalizeAttendance = useCallback(async (verifiedStudentIds: number[]) => {
    if (!sessionId) return;

    try {
      setIsEnding(true);

      const result = await attendanceApi.finalizeSession(sessionId, { verifiedStudentIds });

      // Stop polling
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }

      toast.success(
        `Yoklama sonuçlandırıldı. ${result?.verifiedCount ?? 0} katılım onaylandı.`
      );

      // Invalidate upcoming sessions so the list refreshes
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions'] });
    } catch (err: unknown) {
      console.error('Error finalizing attendance:', err);
      const axiosErr = err as any;
      const msg = axiosErr?.response?.data?.error || axiosErr?.response?.data?.message || 'Yoklama sonuçlandırılamadı';
      toast.error(msg);
    } finally {
      setIsEnding(false);
    }
  }, [sessionId, queryClient]);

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
    refreshQR,
    finalizeAttendance,
    isFullScreenQROpen,
    setIsFullScreenQROpen,
    newAttendees,
    clearNewAttendees,
  };
}
