import { create } from 'zustand';
import type { AttendanceSession, AttendanceResponse } from '@types/attendance.types';

interface SessionState {
  activeSession: AttendanceSession | null;
  qrCodeData: string | null;
  attendanceResult: AttendanceResponse | null;
  setActiveSession: (session: AttendanceSession | null) => void;
  setQrData: (data: string | null) => void;
  setAttendanceResult: (result: AttendanceResponse | null) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  activeSession: null,
  qrCodeData: null,
  attendanceResult: null,
  setActiveSession: (session) => set({ activeSession: session }),
  setQrData: (data) => set({ qrCodeData: data }),
  setAttendanceResult: (result) => set({ attendanceResult: result }),
}));
