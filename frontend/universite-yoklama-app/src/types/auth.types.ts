// ============================================================================
// AUTH TYPES - Kimlik Doğrulama Sistemine Özel Tipler
// ============================================================================

// Import from constants (single source of truth)
import type { UserRole } from '@/utils/constants';

// Import DeviceErrorCode from device.types (single source of truth)
import type { DeviceErrorCode } from './device.types';

// Re-export for backwards compatibility
export type { UserRole, DeviceErrorCode };

// ════════════════════════════════════════════════════════════════════════════
// USER TYPES
// ════════════════════════════════════════════════════════════════════════════

/**
 * Kullanıcı bilgileri
 */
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
  // Backend'de yok, frontend tarafından ekleniyor
  isActive?: boolean;
  createdDate?: string;
  hasActiveDevice?: boolean;
  profileImageUrl?: string;
}

/**
 * JWT token bilgileri
 * Backend sadece tek token dönüyor, refreshToken desteklemiyor
 */
export interface AuthTokens {
  accessToken: string;
  expiresIn: number;       // Backend'den gelen saniye değeri (varsayılan: 900 = 15 dakika)
  expiresAt?: number;      // Token'ın sona erme timestamp'i (computed)
}

// ════════════════════════════════════════════════════════════════════════════
// AUTH STATE
// ════════════════════════════════════════════════════════════════════════════

/**
 * Auth state bilgileri
 */
export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  sessionExpiryWarning: boolean;  // Oturum sona erme uyarısı göster
}

// ════════════════════════════════════════════════════════════════════════════
// LOGIN
// ════════════════════════════════════════════════════════════════════════════

/**
 * Login credentials
 * Öğrenciler için deviceFingerprint ZORUNLU
 */
export interface LoginCredentials {
  email: string;
  password: string;
  deviceFingerprint?: string;
  deviceName?: string;
}

/**
 * Login response
 * Backend: AuthResponseWithDeviceDto
 */
export interface LoginResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
  errorCode?: DeviceErrorCode;
  deviceChangeAllowed?: boolean;
  hasPendingDeviceChangeRequest?: boolean;
  pendingDeviceChangeRequestId?: number;
  /** WebAuthn doğrulama gerekiyor mu (kayıtlı biyometrik cihaz var) */
  webAuthnRequired?: boolean;
  /** Kullanıcının WebAuthn kaydı var mı */
  webAuthnRegistered?: boolean;
}

// ════════════════════════════════════════════════════════════════════════════
// REGISTER
// ════════════════════════════════════════════════════════════════════════════

/**
 * Registration data - Step 1
 * Backend: SendVerificationCodeDto
 */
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

/**
 * Email verification data - Step 2
 * Backend: VerifyEmailAndRegisterDto
 */
export interface VerifyEmailData {
  email: string;
  verificationCode: string;
}

/**
 * Verification code response
 */
export interface SendCodeResponse {
  success: boolean;
  message?: string;
  email?: string;
  expiryTime?: string;
}

// ════════════════════════════════════════════════════════════════════════════
// PASSWORD RESET
// ════════════════════════════════════════════════════════════════════════════

/**
 * Forgot password request
 * Backend: ForgotPasswordRequestDto
 */
export interface ForgotPasswordData {
  email: string;
  userType: string;
  studentNumber?: string;
}

/**
 * Reset password data
 * Backend: SetNewPasswordDto
 */
export interface ResetPasswordData {
  email: string;
  verificationCode: string;
  newPassword: string;
}

// ════════════════════════════════════════════════════════════════════════════
// FACULTY & DEPARTMENT
// ════════════════════════════════════════════════════════════════════════════

/**
 * Faculty (Fakülte)
 */
export interface Faculty {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
}

/**
 * Department (Bölüm)
 */
export interface Department {
  id: number;
  name: string;
  code?: string;
  facultyId: number;
  isActive: boolean;
}

// ════════════════════════════════════════════════════════════════════════════
// DEVICE CHANGE (Unauthenticated 3-Step Flow)
// ════════════════════════════════════════════════════════════════════════════

/**
 * Step 1: Email gönder
 */
export interface DeviceChangeSendCodeData {
  email: string;
}

/**
 * Step 2: OTP doğrula
 */
export interface DeviceChangeVerifyCodeData {
  email: string;
  verificationCode: string;
}

/**
 * Step 2 Response: Verified token
 */
export interface DeviceChangeVerifyResponse {
  success: boolean;
  message?: string;
  verifiedToken?: string;
  email?: string;
}

/**
 * Step 3: Talep oluştur
 */
export interface DeviceChangeSubmitData {
  email: string;
  verifiedToken: string;
  newDeviceFingerprint: string;
  newDeviceName?: string;
  reason: string;
}

/**
 * Step 3 Response
 */
export interface DeviceChangeSubmitResponse {
  success: boolean;
  message?: string;
  requestId?: number;
}

// ════════════════════════════════════════════════════════════════════════════
// AUTH CONTEXT VALUE
// ════════════════════════════════════════════════════════════════════════════

/**
 * AuthContext value - tüm auth fonksiyonları
 */
export interface AuthContextValue extends AuthState {
  // Authentication
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  logout: () => void;
  register: (data: RegisterData) => Promise<SendCodeResponse>;
  verifyEmail: (data: VerifyEmailData) => Promise<LoginResponse>;

  // Password Reset
  forgotPassword: (data: ForgotPasswordData) => Promise<SendCodeResponse>;
  verifyResetCode: (email: string, code: string) => Promise<SendCodeResponse>;
  resetPassword: (data: ResetPasswordData) => Promise<LoginResponse>;

  // Session Management
  dismissSessionWarning: () => void;
  extendSession: () => void;

  // User Management
  updateUser: (user: Partial<User>) => void;
  clearError: () => void;

  // Navigation Bridge
  setNavigate: (navigate: (path: string) => void) => void;
}

