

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


export type DeviceChangeRequestStatus = 'Pending' | 'Approved' | 'Rejected';


export type DevicePlatform = 'Web' | 'MobileWeb' | 'Mobile';



export interface CreateDeviceChangeRequestDto {
  newDeviceFingerprint: string;
  newDeviceName?: string;
  reason: string;
}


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
  oldDevicePlatform?: DevicePlatform;
  newDevicePlatform?: DevicePlatform;

  oldDeviceName?: string;

  oldDeviceLastSeenAt?: string;

  files?: DeviceChangeRequestFile[];
}


export interface BackupCodeStatus {
  activeCount: number;
  totalGenerated: number;
  hasCodes: boolean;
}

export interface BackupCodeGenerate {
  codes: string[];
  generatedAt: string;
  warning: string;
}

export interface BackupCodeVerifyResponse {
  verified: boolean;
  remainingCount: number;
  lowWarning: boolean;
}


export interface PushRegisterDto {
  token: string;
  provider: 'fcm' | 'apns' | 'web-push';
  platform: 'android' | 'ios' | 'web';
  deviceName?: string;
  locale?: string;
}


export interface MyDevice {
  id: number;

  source: 'student' | 'webauthn';
  deviceName?: string;
  platform?: string;
  registeredAt: string;
  lastSeenAt: string;
  userAgent?: string;
  isHardwareBacked?: boolean;
  securityLevel?: string;
}


export interface DeviceChangeRequestFile {
  id: number;
  originalFileName: string;
  contentType: string;
  fileSize: number;
  uploadedAt: string;
}


export interface DeviceChangeRequestList {
  requests: DeviceChangeRequest[];
  totalCount: number;
  pendingCount: number;
}


export interface ApproveDeviceChangeDto {
  adminNotes?: string;
}


export interface RejectDeviceChangeDto {
  reason: string;
  adminNotes?: string;
}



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
  platform?: DevicePlatform;
  isHardwareBacked?: boolean;
  securityLevel?: string;
}


export interface StudentDeviceList {
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  devices: StudentDevice[];
  activeDevice?: StudentDevice;
  totalCount: number;
}


export interface DeactivateDeviceDto {
  reason: string;
  source?: 'webauthn' | 'student_device';
}



export interface DeviceStats {
  totalDevices: number;
  activeDevices: number;
  pendingRequests: number;
  requestsLast24Hours: number;
  mismatchesLast24Hours: number;
  approvedLast7Days: number;
  rejectedLast7Days: number;
}


export interface DepartmentDeviceStats {
  departmentId: number;
  departmentName: string;
  totalStudents: number;
  studentsWithDevice: number;
  pendingRequests: number;
  mismatchesLast24Hours: number;
}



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



export interface DeviceChangeQuota {
  selfServiceCount: number;
  selfServiceLimit: number;
  selfServiceRemaining: number;
  canDeactivateSelfService: boolean;

  changeRequestCount: number;
  changeRequestLimit: number;
  changeRequestRemaining: number;
  canCreateRequest: boolean;

  currentSemesterName: string | null;
}


export interface DeviceStatus {
  hasActiveDevice: boolean;
  activeDevice?: StudentDevice;
  hasPendingRequest: boolean;
  pendingRequestId?: number;
  canRequestChange: boolean;
  quota: DeviceChangeQuota;
}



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
  platform?: DevicePlatform;
  isHardwareBacked?: boolean;
  securityLevel?: string;
}


export interface StudentDeviceOverviewList {
  students: StudentDeviceOverview[];
  totalCount: number;
  page: number;
  pageSize: number;
}


export interface StudentDeviceItem {
  credentialId: number;

  source: 'webauthn' | 'student_device';
  deviceName?: string;
  platform?: DevicePlatform;
  registeredAt?: string;
  lastUsedAt?: string;
  registeredFromIp?: string;
  userAgent?: string;

  dpopThumbprintSuffix?: string;

  aaGuid?: string;
  backupEligible?: boolean;
  backupState?: boolean;
  transports?: string;
  signCount?: number;

  attestationFormat?: string;

  isHardwareBacked?: boolean;

  securityLevel?: string;
  deviceModel?: string;
  osVersion?: string;
  brand?: string;

  deviceHashSuffix?: string;
}


export interface StudentDeviceGroup {
  userId: number;
  fullName?: string;
  studentNumber?: string;
  email?: string;
  departmentId?: number;
  departmentName?: string;
  hasActiveCredential: boolean;
  devices: StudentDeviceItem[];
}

export interface StudentDeviceGroupList {
  students: StudentDeviceGroup[];
  totalCount: number;
  page: number;
  pageSize: number;
}

