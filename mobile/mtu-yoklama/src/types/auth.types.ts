export type UserRole = 'Student' | 'Teacher' | 'Admin' | 'SuperAdmin' | 'AlfaAdmin';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserRole;
  studentNumber?: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  isEmailVerified: boolean;
  isActive?: boolean;
  forcePasswordChange?: boolean;
  createdDate?: string;
  hasActiveDevice?: boolean;
  profileImageUrl?: string;
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
  expiresAt?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
  forcePasswordChange?: boolean;
  webAuthnRequired?: boolean;
  webAuthnRegistered?: boolean;
  assertionOptionsJson?: string;
  registrationOptionsJson?: string;
  /** Mobil: cihaz veritabanında kayıtlı değil → DeviceBinding ekranına git */
  deviceBindingRequired?: boolean;
  /** DeviceBinding için 5 dk geçerli kısıtlı JWT */
  tempToken?: string;
  /** Bu cihaz başka bir kullanıcıya kayıtlı (cross-user collision) → giriş engellendi */
  deviceConflict?: boolean;
  /** Hesabın zaten aktif cihazı/credential'ı var → DeviceChangeRequest gerekli */
  requireDeviceChange?: boolean;
  /** DPoP key'in donanım güvenlik seviyesi (telemetri) */
  deviceSecurityLevel?: string;

  /** Phase 9: Risk skoru (0-100+) */
  riskScore?: number;
  /** Phase 9: 'allow' | 'warn' | 'stepUp' | 'block' */
  riskAction?: 'allow' | 'warn' | 'stepUp' | 'block';
  /** Phase 9: Risk skor sebepleri */
  riskReasons?: string[];
  /** Backup code login: kalan aktif yedek kod sayısı */
  remainingBackupCodes?: number;
  /** Backup code login: ≤2 kod uyarısı */
  backupCodeLowWarning?: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  userType: 'Student' | 'Teacher';
  studentNumber?: string;
  facultyId: number;
  departmentId: number;
}

export interface CheckAvailabilityData {
  email: string;
  studentNumber?: string;
  userType?: 'Student' | 'Teacher';
  facultyId?: number;
  departmentId?: number;
}

export interface VerifyEmailData {
  email: string;
  verificationCode: string;
}

export interface SendCodeResponse {
  success: boolean;
  message?: string;
  email?: string;
  expiryTime?: string;
}

export interface ForgotPasswordData {
  email: string;
  userType?: string;
  studentNumber?: string;
}

export interface ResetPasswordData {
  email: string;
  verificationCode: string;
  newPassword: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface Faculty {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
  type?: number;
}

export interface Department {
  id: number;
  name: string;
  code?: string;
  facultyId: number;
  isActive: boolean;
}

export interface VerifyWebAuthnData {
  email: string;
  assertionResponseJson: string;
}

export interface RegisterDeviceData {
  email: string;
  attestationResponseJson: string;
  deviceName?: string;
}

export interface WebAuthnLoginResult {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
}

export interface DeviceChangeDocument {
  uri: string;
  name: string;
  type: string;
}

export interface DeviceChangeSubmitData {
  email: string;
  verifiedToken: string;
  reason: string;
  document?: DeviceChangeDocument;
  newDeviceFingerprint?: string;
  newDeviceName?: string;
}

export interface DeviceChangeVerifyResult {
  success: boolean;
  message?: string;
  verifiedToken?: string;
  email?: string;
}

export interface DeviceChangeSubmitResult {
  success: boolean;
  message?: string;
  requestId?: number;
}
