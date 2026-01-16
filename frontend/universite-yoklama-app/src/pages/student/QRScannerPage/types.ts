// QR Scanner Page Types

export type ScanState = 'idle' | 'scanning' | 'processing' | 'success' | 'error';

export type CameraPermission = 'granted' | 'denied' | 'prompt';

export interface AttendanceResponse {
  success: boolean;
  message: string;
  sessionId?: number;
  isLocationValid?: boolean;
  distanceFromClassroom?: number | null;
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
