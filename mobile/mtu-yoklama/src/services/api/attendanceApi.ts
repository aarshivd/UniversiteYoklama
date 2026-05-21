import NetInfo from '@react-native-community/netinfo';
import { AxiosError } from 'axios';
import apiClient from './apiClient';
import { enqueueRequest } from '@services/offline/offlineQueue';
import type { ApiResponse } from '@/types/api.types';

function isNetworkOrTimeoutError(err: unknown): boolean {
  if (err instanceof AxiosError) {
    return (
      err.code === 'ECONNABORTED' ||
      err.code === 'ERR_NETWORK' ||
      err.code === 'ERR_SSL_PINNING' ||
      !err.response
    );
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return msg.includes('network') || msg.includes('timeout') || msg.includes('econnrefused');
  }
  return false;
}

function generateIdempotencyKey(): string {
  if (typeof (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID === 'function') {
    return (globalThis as { crypto: { randomUUID: () => string } }).crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}-${Math.random().toString(36).slice(2, 11)}`;
}

export interface OfflineQueuedResult {
  queued: true;
  queueId: string;
  message: string;
}

function isOfflineState(state: { isConnected: boolean | null; isInternetReachable: boolean | null }): boolean {
  if (state.isConnected === false) return true;
  if (state.isInternetReachable === false) return true;
  return false;
}

export interface SubmitAttendanceDto {
  qrCodeData: string;
  locationLatitude: number;
  locationLongitude: number;
  /** Phase 7: GPS spoofing detection. Backend STRICT mode'da kayıt PendingReview'a düşer. */
  locationMocked?: boolean;
  locationAccuracy?: number;
}

export interface AttendanceSubmitWithCodeDto {
  sessionId?: number;
  sessionCode?: string;
  latitude?: number;
  longitude?: number;
}

export interface AttendanceResponse {
  success: boolean;
  message: string;
  sessionId: number;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  attendanceTime?: string;
  failureReason?: string;
  timestamp: string;
}

export interface BlockTimeRange {
  startTime: string;
  endTime: string;
}

export interface AttendanceRecord {
  id: number;
  sessionId: number;
  studentId: number;
  studentNumber: string;
  studentName: string;
  timestamp: string;
  isPresent: boolean;
  locationLatitude?: number;
  locationLongitude?: number;
  distanceFromClassroom?: number;
  isLocationValid: boolean;
  isExcused: boolean;
  courseName?: string;
  sessionCode?: string;
  sessionDate?: string;
  excuseReason?: string;
  status?: string;
  blockGroupId?: string;
  blockSize?: number;
  blockTimeRanges?: BlockTimeRange[];
}

export interface BlockMember {
  sessionId: number;
  sessionTemplateId?: number;
  startTime: string;
  endTime: string;
  isOwner: boolean;
  sessionType: string;
  isFinalized: boolean;
}

export interface BlockAttendanceSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId?: number;
  classroomName: string;
  buildingName: string;
  teacherName: string;
  sessionCode: string;
  qrCodeData?: string;
  startTime: string;
  endTime: string;
  validityDuration: number;
  codeValidityDuration: number;
  isActive: boolean;
  blockGroupId?: string;
  blockOwnerSessionId?: number;
  blockSize?: number;
  members: BlockMember[];
}

export interface StartBlockRequest {
  sessionTemplateIds: number[];
  durationMinutes: number;
}

export interface UpcomingSessionMobile {
  sessionTemplateId: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomName?: string;
  buildingName?: string;
  latitude?: number | null;
  longitude?: number | null;
  sessionType: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  tolerance: number;
  canStart: boolean;
  minutesUntilStart: number;
  hasActiveSession: boolean;
  activeSessionId?: number;
  isFinalized?: boolean;
  blockGroupId?: string;
  isBlockMember?: boolean;
  isBlockOwner?: boolean;
  blockSize?: number;
}

export interface StudentAttendance {
  sessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  sessionType: string;
  startTime: string;
  endTime: string;
  isPresent: boolean;
  isExcused: boolean;
  checkinTime?: string;
  isLocationValid?: boolean;
  distanceFromClassroom?: number;
  status: string;
  classroomName?: string | null;
  buildingName?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
}

export interface AttendanceAttempt {
  id: number;
  studentId: number;
  sessionId: number;
  attemptTime: string;
  isSuccessful: boolean;
  failureReason?: string;
  latitude?: number;
  longitude?: number;
}

/**
 * Öğrencinin "şu an scan ettim, öğretmen sonuçlandırmasını bekliyorum" durumu.
 * Backend `/attendance/student/{studentId}/pending-attendance` döner.
 */
export interface PendingAttendance {
  recordId: number;
  sessionId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  sessionType: string;
  scannedAt: string;
  sessionEndTime: string;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
}

export const attendanceApi = {
  async submit(dto: SubmitAttendanceDto): Promise<AttendanceRecord | OfflineQueuedResult> {
    const idempotencyKey = generateIdempotencyKey();
    const netState = await NetInfo.fetch();
    if (isOfflineState(netState)) {
      const queueId = idempotencyKey;
      enqueueRequest({
        id: queueId,
        endpoint: '/attendance/submit',
        method: 'POST',
        body: dto,
        idempotencyKey,
      });
      return {
        queued: true,
        queueId,
        message: 'Yoklama çevrimdışı kuyruğa alındı, bağlantı sağlandığında gönderilecek.',
      };
    }
    try {
      const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>(
        '/attendance/submit',
        dto,
        { headers: { 'Idempotency-Key': idempotencyKey }, timeout: 15000 }
      );
      return data.data!;
    } catch (err) {
      if (isNetworkOrTimeoutError(err)) {
        enqueueRequest({
          id: idempotencyKey,
          endpoint: '/attendance/submit',
          method: 'POST',
          body: dto,
          idempotencyKey,
        });
        return {
          queued: true,
          queueId: idempotencyKey,
          message: 'Ağ hatası — yoklama kuyruğa alındı, bağlantı sağlandığında gönderilecek.',
        };
      }
      throw err;
    }
  },

  async submitWithCode(dto: AttendanceSubmitWithCodeDto): Promise<AttendanceResponse | OfflineQueuedResult> {
    const idempotencyKey = generateIdempotencyKey();
    const netState = await NetInfo.fetch();
    if (isOfflineState(netState)) {
      const queueId = idempotencyKey;
      enqueueRequest({
        id: queueId,
        endpoint: '/attendance/submit-with-code',
        method: 'POST',
        body: dto,
        idempotencyKey,
      });
      return {
        queued: true,
        queueId,
        message: 'Yoklama çevrimdışı kuyruğa alındı, bağlantı sağlandığında gönderilecek.',
      };
    }
    try {
      const { data } = await apiClient.post<ApiResponse<AttendanceResponse>>(
        '/attendance/submit-with-code',
        dto,
        { headers: { 'Idempotency-Key': idempotencyKey }, timeout: 15000 }
      );
      return data.data!;
    } catch (err) {
      if (isNetworkOrTimeoutError(err)) {
        enqueueRequest({
          id: idempotencyKey,
          endpoint: '/attendance/submit-with-code',
          method: 'POST',
          body: dto,
          idempotencyKey,
        });
        return {
          queued: true,
          queueId: idempotencyKey,
          message: 'Ağ hatası — yoklama kuyruğa alındı, bağlantı sağlandığında gönderilecek.',
        };
      }
      throw err;
    }
  },

  async getStudentHistory(studentId: number, semesterId?: number | null): Promise<StudentAttendance[]> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());
    const qs = params.toString();
    const url = qs ? `/attendance/student/${studentId}?${qs}` : `/attendance/student/${studentId}`;
    const { data } = await apiClient.get<ApiResponse<StudentAttendance[]>>(url);
    return data.data || [];
  },

  async getStudentCourseHistory(studentId: number, courseId: number): Promise<StudentAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAttendance[]>>(
      `/attendance/student-history/${studentId}/${courseId}`
    );
    return data.data || [];
  },

  async getStudentUnexcusedRecords(studentId: number): Promise<AttendanceRecord[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceRecord[]>>(
      `/attendance/student/${studentId}/unexcused`
    );
    return data.data || [];
  },

  async getAttempts(sessionId: number, studentId: number): Promise<AttendanceAttempt[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceAttempt[]>>(
      `/attendance/attempts/${sessionId}/${studentId}`
    );
    return data.data || [];
  },

  async getPendingAttendance(studentId: number): Promise<PendingAttendance | null> {
    const { data } = await apiClient.get<ApiResponse<PendingAttendance | null>>(
      `/attendance/student/${studentId}/pending-attendance`
    );
    return data.data ?? null;
  },

  async getUpcomingSessions(): Promise<UpcomingSessionMobile[]> {
    const { data } = await apiClient.get<ApiResponse<UpcomingSessionMobile[]>>(
      '/attendance/upcoming-sessions'
    );
    return data.data || [];
  },

  async startBlock(dto: StartBlockRequest): Promise<BlockAttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<BlockAttendanceSession>>(
      '/attendance/start-block',
      dto
    );
    return data.data!;
  },

  async getBlockMembers(sessionId: number): Promise<BlockMember[]> {
    const { data } = await apiClient.get<ApiResponse<BlockMember[]>>(
      `/attendance/session/${sessionId}/block-members`
    );
    return data.data || [];
  },
};

export default attendanceApi;
