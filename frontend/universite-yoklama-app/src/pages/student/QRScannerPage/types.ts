// QR Scanner Page Types

/**
 * Scanner state machine states
 */
export type ScanState = 'idle' | 'scanning' | 'processing' | 'success' | 'error';

/**
 * Camera permission status
 */
export type CameraPermission = 'granted' | 'denied' | 'prompt';

/**
 * Location status for display
 */
export type LocationStatusType = 'loading' | 'valid' | 'invalid' | 'error' | 'refreshing';

/**
 * Attendance API response
 */
export interface AttendanceResponse {
  success: boolean;
  message: string;
  sessionId?: number;
  isLocationValid?: boolean;
  distanceFromClassroom?: number | null;
  attendanceTime?: string;
  failureReason?: string;
}

/**
 * QR Scanner internal state
 */
export interface QRScannerState {
  scanState: ScanState;
  torchEnabled: boolean;
  cameraPermission: CameraPermission;
  result: AttendanceResponse | null;
  scannedCode: string | null;
}

/**
 * Location position data
 */
export interface LocationPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

/**
 * Extended location position with validation
 */
export interface ExtendedLocationPosition extends LocationPosition {
  isValid: boolean;
  validationMessage?: string;
}

/**
 * QR code parsed data from teacher's QR
 */
export interface QRCodeData {
  sessionId: number;
  courseId?: number;
  sessionCode: string;
  timestamp?: string;
  expiresAt?: string;
  token?: string;
}

/**
 * Attendance submission request
 */
export interface AttendanceSubmitRequest {
  sessionId: number;
  sessionCode: string;
  latitude?: number;
  longitude?: number;
  deviceFingerprint?: string;
}
