export const DEVICE_ERROR_CODES = {
  DEVICE_MISMATCH: 'DEVICE_MISMATCH',
  DEVICE_NOT_REGISTERED: 'DEVICE_NOT_REGISTERED',
  DEVICE_CHANGE_LIMIT: 'DEVICE_CHANGE_LIMIT',
  DEVICE_CHANGE_PENDING: 'DEVICE_CHANGE_PENDING',
} as const;

export type DeviceChangeRequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface StudentDevice {
  id: number;
  userId: number;
  deviceHashSuffix?: string;
  deviceName?: string;
  registeredAt: string;
  lastUsedAt: string;
  isActive: boolean;
  deactivatedAt?: string;
  deactivationReason?: string;
}

export interface DeviceChangeRequest {
  id: number;
  userId: number;
  studentName?: string;
  studentNumber?: string;
  studentEmail?: string;
  oldDeviceHashSuffix?: string;
  newDeviceHashSuffix?: string;
  newDeviceName?: string;
  reason?: string;
  status: DeviceChangeRequestStatus;
  requestedAt: string;
  processedAt?: string;
  processedByName?: string;
  adminNotes?: string;
}

/**
 * Backend cihaz değişiklik kotası — dönem (semester) bazlı.
 * İş kuralı: dönem başına 2 self-service kaldırma + 3 admin onaylı talep.
 */
export interface DeviceChangeQuota {
  // Self-service kaldırma kotası
  selfServiceCount: number;
  selfServiceLimit: number;
  selfServiceRemaining: number;
  canDeactivateSelfService: boolean;

  // Admin onaylı değişiklik talebi kotası
  changeRequestCount: number;
  changeRequestLimit: number;
  changeRequestRemaining: number;
  canCreateRequest: boolean;

  currentSemesterName: string | null;
}

export interface DeviceStatus {
  hasActiveDevice: boolean;
  device?: StudentDevice;
  changeQuota?: DeviceChangeQuota;
  hasPendingRequest: boolean;
}
