import { create } from 'zustand';
import type { AttendanceSession, AttendanceResponse } from '@/types/attendance.types';

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

interface SessionState {
  activeSession: AttendanceSession | null;
  qrCodeData: string | null;
  attendanceResult: AttendanceResponse | null;
  lastActivity: number;
  blocked: boolean;
  blockReason: string | null;
  setActiveSession: (session: AttendanceSession | null) => void;
  setQrData: (data: string | null) => void;
  setAttendanceResult: (result: AttendanceResponse | null) => void;
  touch: () => void;
  isExpired: () => boolean;
  setBlocked: (blocked: boolean, reason?: string) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  activeSession: null,
  qrCodeData: null,
  attendanceResult: null,
  lastActivity: Date.now(),
  blocked: false,
  blockReason: null,
  setActiveSession: (session) => set({ activeSession: session }),
  setQrData: (data) => set({ qrCodeData: data }),
  setAttendanceResult: (result) => set({ attendanceResult: result }),
  touch: () => set({ lastActivity: Date.now() }),
  isExpired: () => Date.now() - get().lastActivity > INACTIVITY_TIMEOUT_MS,
  setBlocked: (blocked, reason) => set({ blocked, blockReason: reason ?? null }),
  reset: () =>
    set({
      activeSession: null,
      qrCodeData: null,
      attendanceResult: null,
      lastActivity: Date.now(),
      blocked: false,
      blockReason: null,
    }),
}));

export const SESSION_TIMEOUT_MS = INACTIVITY_TIMEOUT_MS;
