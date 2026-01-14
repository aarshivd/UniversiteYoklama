// ============================================================================
// AUTH TYPES - Kimlik Doğrulama Sistemine Özel Tipler
// ============================================================================

// User role type is imported from constants for consistency
export type { UserRole } from '@/utils/constants';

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
  userType: 'Student' | 'Teacher' | 'Admin' | 'SuperAdmin' | 'AlfaAdmin';
  studentNumber?: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  createdDate: string;
  hasActiveDevice?: boolean;
  profileImageUrl?: string;
}

/**
 * JWT token bilgileri
 */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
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
}

// ════════════════════════════════════════════════════════════════════════════
// DEVICE ERROR CODES
// ════════════════════════════════════════════════════════════════════════════

/**
 * Cihaz doğrulama hata kodları
 */
export type DeviceErrorCode =
  | 'DEVICE_REQUIRED'
  | 'DEVICE_MISMATCH'
  | 'NO_ACTIVE_DEVICE'
  | 'TOKEN_REVOKED'
  | 'PENDING_REQUEST_EXISTS'
  | 'RATE_LIMIT_EXCEEDED';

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
// AUTH CONTEXT VALUE
// ════════════════════════════════════════════════════════════════════════════

/**
 * AuthContext value - tüm auth fonksiyonları
 */
export interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  logout: () => void;
  register: (data: RegisterData) => Promise<SendCodeResponse>;
  verifyEmail: (data: VerifyEmailData) => Promise<LoginResponse>;
  forgotPassword: (data: ForgotPasswordData) => Promise<SendCodeResponse>;
  verifyResetCode: (email: string, code: string) => Promise<SendCodeResponse>;
  resetPassword: (data: ResetPasswordData) => Promise<LoginResponse>;
  refreshToken: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  clearError: () => void;
}

// ════════════════════════════════════════════════════════════════════════════
// DEVICE TYPES
// ════════════════════════════════════════════════════════════════════════════

export interface DeviceInfo {
  fingerprint: string;
  userAgent: string;
  platform: string;
  screenResolution: string;
  timezone: string;
  language: string;
}
