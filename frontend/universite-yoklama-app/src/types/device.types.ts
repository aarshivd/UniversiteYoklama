// ═══════════════════════════════════════════════════════════════════════════════
// DEVICE TYPES - Cihaz Yönetimi Tipleri
// Backend: DeviceDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Cihaz hata kodları
 */
export const DEVICE_ERROR_CODES = {
  DEVICE_REQUIRED: 'DEVICE_REQUIRED',
  DEVICE_MISMATCH: 'DEVICE_MISMATCH',
  NO_ACTIVE_DEVICE: 'NO_ACTIVE_DEVICE',
  TOKEN_REVOKED: 'TOKEN_REVOKED',
  TOKEN_VERSION_MISMATCH: 'TOKEN_VERSION_MISMATCH',
  PENDING_REQUEST_EXISTS: 'PENDING_REQUEST_EXISTS',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  UNAUTHORIZED: 'UNAUTHORIZED',
} as const;

export type DeviceErrorCode = typeof DEVICE_ERROR_CODES[keyof typeof DEVICE_ERROR_CODES];

/**
 * Cihaz değişiklik talebi durumu
 */
export type DeviceChangeRequestStatus = 'Pending' | 'Approved' | 'Rejected';

// ─────────────────────────────────────────────────────────────────────────────
// DEVICE CHANGE REQUEST
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cihaz değişiklik talebi oluşturma
 * Backend: CreateDeviceChangeRequestDto
 */
export interface CreateDeviceChangeRequestDto {
  newDeviceFingerprint: string;
  newDeviceName?: string;
  reason: string;
}

/**
 * Cihaz değişiklik talebi
 * Backend: DeviceChangeRequestDto
 */
export interface DeviceChangeRequest {
  id: number;
  userId: number;
  studentName?: string;
  studentNumber?: string;
  studentEmail?: string;
  departmentId?: number;
  departmentName?: string;
  facultyId?: number;
  facultyName?: string;
  studentDepartmentId?: number;
  studentFacultyId?: number;
  oldDeviceHashSuffix?: string;
  newDeviceHashSuffix?: string;
  newDeviceName?: string;
  reason?: string;
  requestedAt: string;
  status: DeviceChangeRequestStatus;
  processedAt?: string;
  processedByName?: string;
  adminNotes?: string;
  requestedFromIp?: string;
}

/**
 * Cihaz değişiklik talepleri listesi
 * Backend: DeviceChangeRequestListDto
 */
export interface DeviceChangeRequestList {
  requests: DeviceChangeRequest[];
  totalCount: number;
  pendingCount: number;
}

/**
 * Talep onaylama
 * Backend: ApproveDeviceChangeDto
 */
export interface ApproveDeviceChangeDto {
  adminNotes?: string;
}

/**
 * Talep reddetme
 * Backend: RejectDeviceChangeDto
 */
export interface RejectDeviceChangeDto {
  reason: string;
  adminNotes?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT DEVICE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğrenci cihaz bilgisi
 * Backend: StudentDeviceDto
 */
export interface StudentDevice {
  id: number;
  userId: number;
  deviceHashSuffix?: string;
  deviceName?: string;
  registeredAt: string;
  lastUsedAt: string;
  isActive: boolean;
  deactivatedAt?: string;
  deactivatedByName?: string;
  deactivationReason?: string;
}

/**
 * Öğrenci cihaz listesi
 * Backend: StudentDeviceListDto
 */
export interface StudentDeviceList {
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  devices: StudentDevice[];
  activeDevice?: StudentDevice;
  totalCount: number;
}

/**
 * Cihaz deaktive etme
 * Backend: DeactivateDeviceDto
 */
export interface DeactivateDeviceDto {
  reason: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// DEVICE STATISTICS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cihaz istatistikleri
 * Backend: DeviceStatsDto
 */
export interface DeviceStats {
  totalDevices: number;
  activeDevices: number;
  pendingRequests: number;
  requestsLast24Hours: number;
  mismatchesLast24Hours: number;
  approvedLast7Days: number;
  rejectedLast7Days: number;
}

/**
 * Bölüm bazlı cihaz istatistikleri
 * Backend: DepartmentDeviceStatsDto
 */
export interface DepartmentDeviceStats {
  departmentId: number;
  departmentName: string;
  totalStudents: number;
  studentsWithDevice: number;
  pendingRequests: number;
  mismatchesLast24Hours: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// DEVICE AUDIT LOG
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cihaz audit log
 * Backend: DeviceAuditLogDto
 */
export interface DeviceAuditLog {
  id: number;
  userId?: number;
  userName?: string;
  userEmail?: string;
  action: string;
  details?: string;
  ipAddress?: string;
  endpoint?: string;
  isSuccess: boolean;
  errorMessage?: string;
  createdAt: string;
  deviceHashSuffix?: string;
  userAgent?: string;
}

/**
 * Audit log filtre
 * Backend: AuditLogFilterDto
 */
export interface DeviceAuditLogFilter {
  userId?: number;
  departmentId?: number;
  facultyId?: number;
  action?: string;
  startDate?: string;
  endDate?: string;
  isSuccess?: boolean;
  searchTerm?: string;
  page?: number;
  pageSize?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// DEVICE QUOTA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cihaz değişiklik kotası
 * Backend: DevicesController.GetRequestQuota() inline response
 */
export interface DeviceChangeQuota {
  used: number;
  remaining: number;
  maxPerMonth: number;
  canCreateRequest: boolean;
}

/**
 * Cihaz durumu
 */
export interface DeviceStatus {
  hasActiveDevice: boolean;
  activeDevice?: StudentDevice;
  hasPendingRequest: boolean;
  pendingRequestId?: number;
  canRequestChange: boolean;
  quota: DeviceChangeQuota;
}

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT DEVICE OVERVIEW (Admin Panel)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğrenci cihaz özet bilgisi (admin tablosu satırı)
 * Backend: StudentDeviceOverviewDto
 */
export interface StudentDeviceOverview {
  userId: number;
  fullName?: string;
  studentNumber?: string;
  email?: string;
  departmentId?: number;
  departmentName?: string;
  hasActiveCredential: boolean;
  credentialId?: number;
  deviceName?: string;
  registeredAt?: string;
  lastUsedAt?: string;
  aaGuid?: string;
  backupEligible?: boolean;
  backupState?: boolean;
  dpopThumbprintSuffix?: string;
  registeredFromIp?: string;
  userAgent?: string;
}

/**
 * Öğrenci cihaz özet listesi (paginated)
 * Backend: StudentDeviceOverviewListDto
 */
export interface StudentDeviceOverviewList {
  students: StudentDeviceOverview[];
  totalCount: number;
  page: number;
  pageSize: number;
}
