

export type ScanState = 'idle' | 'scanning' | 'processing' | 'success' | 'error';


export type CameraPermission = 'granted' | 'denied' | 'prompt';


export type LocationStatusType = 'loading' | 'valid' | 'invalid' | 'error' | 'refreshing';


export interface AttendanceResponse {
  success: boolean;
  message: string;
  sessionId?: number;
  isLocationValid?: boolean;
  distanceFromClassroom?: number | null;
  attendanceTime?: string;
  failureReason?: string;
}


export interface QRScannerState {
  scanState: ScanState;
  torchEnabled: boolean;
  cameraPermission: CameraPermission;
  result: AttendanceResponse | null;
  scannedCode: string | null;
}


export interface LocationPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}


export interface ExtendedLocationPosition extends LocationPosition {
  isValid: boolean;
  validationMessage?: string;
}


export interface QRCodeData {
  sessionId: number;
  courseId?: number;
  sessionCode: string;
  timestamp?: string;
  expiresAt?: string;
  token?: string;
}


export interface AttendanceSubmitRequest {
  sessionId: number;
  sessionCode: string;
  latitude?: number;
  longitude?: number;
}

