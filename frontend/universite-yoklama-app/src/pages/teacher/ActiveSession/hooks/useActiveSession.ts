import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { attendanceApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type {
  LiveSessionDto,
  SessionStats,
  EndSessionDto,
} from '../types';

interface UseActiveSessionResult {
  // Session data
  session: LiveSessionDto | null;
  stats: SessionStats;

  // Loading states
  isLoading: boolean;
  isRefreshingQR: boolean;
  isEnding: boolean;

  // Error
  error: string | null;

  // Actions
  refreshQR: () => Promise<void>;
  endSession: (markAbsent?: boolean) => Promise<void>;
  refetch: () => Promise<void>;

  // Modal states
  isEndModalOpen: boolean;
  setIsEndModalOpen: (open: boolean) => void;
  isFullScreenQROpen: boolean;
  setIsFullScreenQROpen: (open: boolean) => void;

  // New attendees (for animation)
  newAttendees: number[];
  clearNewAttendees: () => void;
}

const POLLING_INTERVAL = 5000; // 5 seconds

export function useActiveSession(sessionId: number | undefined): UseActiveSessionResult {
  const navigate = useNavigate();

  // State
  const [session, setSession] = useState<LiveSessionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingQR, setIsRefreshingQR] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [isFullScreenQROpen, setIsFullScreenQROpen] = useState(false);

  // Track new attendees for animation
  const [newAttendees, setNewAttendees] = useState<number[]>([]);
  const previousAttendeeIds = useRef<Set<number>>(new Set());

  // Polling ref
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch session data
  const fetchSession = useCallback(async () => {
    if (!sessionId) return;

    try {
      const result = await attendanceApi.getSessionLive(sessionId);

      // Check for new attendees
      if (result.attendedStudents) {
        const currentIds = new Set(result.attendedStudents.map((s: any) => s.studentId));
        const newIds: number[] = [];

        currentIds.forEach(id => {
          if (!previousAttendeeIds.current.has(id)) {
            newIds.push(id);
          }
        });

        if (newIds.length > 0 && previousAttendeeIds.current.size > 0) {
          setNewAttendees(newIds);
          // Show toast for new attendees
          if (newIds.length === 1) {
            const student = result.attendedStudents.find((s: any) => s.studentId === newIds[0]);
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
    } catch (err: any) {
      console.error('Error fetching session:', err);
      // Only set error if this is the initial load
      if (!session) {
        setError('Oturum verileri alınamadı');
      }
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, session]);

  // Start polling
  useEffect(() => {
    fetchSession();

    pollingRef.current = setInterval(fetchSession, POLLING_INTERVAL);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [fetchSession]);

  // Calculate stats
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

    const now = new Date().getTime();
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

  // Refresh QR code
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
    } catch (err: any) {
      console.error('Error refreshing QR:', err);
      toast.error('QR kod yenilenemedi');
    } finally {
      setIsRefreshingQR(false);
    }
  }, [sessionId]);

  // End session
  const endSession = useCallback(async (markAbsent: boolean = true) => {
    if (!sessionId) return;

    try {
      setIsEnding(true);

      const dto: EndSessionDto = {
        markAbsentForNotAttended: markAbsent,
      };

      const result = await attendanceApi.endSession(sessionId, dto);

      // Stop polling
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }

      toast.success(
        `Oturum sonlandırıldı. ${result.totalPresent || session?.presentCount || 0} katılım kaydedildi.`
      );

      setIsEndModalOpen(false);

      // Navigate to session history
      navigate('/teacher/session-history');
    } catch (err: any) {
      console.error('Error ending session:', err);
      toast.error('Oturum sonlandırılamadı');
    } finally {
      setIsEnding(false);
    }
  }, [sessionId, session, navigate]);

  // Clear new attendees (after animation)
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
    endSession,
    refetch: fetchSession,
    isEndModalOpen,
    setIsEndModalOpen,
    isFullScreenQROpen,
    setIsFullScreenQROpen,
    newAttendees,
    clearNewAttendees,
  };
}
