export const DEVICE_ERROR_CODES = {
  DEVICE_MISMATCH: 'DEVICE_MISMATCH',
  DEVICE_NOT_REGISTERED: 'DEVICE_NOT_REGISTERED',
  DEVICE_CHANGE_LIMIT: 'DEVICE_CHANGE_LIMIT',
  DEVICE_CHANGE_PENDING: 'DEVICE_CHANGE_PENDING',
} as const;

export type DeviceChangeRequestStatus = 'Pending' | 'Approved' | 'Rejected';

export interface StudentDevice {
  deviceHashSuffix: string;
  deviceName: string;
  registeredAt: string;
  lastUsedAt: string;
  isActive: boolean;
}

export interface DeviceChangeRequest {
  id: number;
  studentId: number;
  studentName: string;
  studentNumber: string;
  oldDeviceHash?: string;
  newDeviceFingerprint: string;
  reason: string;
  evidenceUrl?: string;
  status: DeviceChangeRequestStatus;
  requestedAt: string;
  processedAt?: string;
  processedByName?: string;
  adminNotes?: string;
}

export interface DeviceChangeQuota {
  used: number;
  remaining: number;
  maxPerSemester: number;
}

export interface DeviceStatus {
  hasActiveDevice: boolean;
  device?: StudentDevice;
  changeQuota?: DeviceChangeQuota;
  hasPendingRequest: boolean;
}
