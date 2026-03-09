// ============================================================================
// AUTH TYPES - Kimlik Doğrulama Sistemine Özel Tipler
// ============================================================================

// Import from constants (single source of truth)
import type { UserRole } from '@/utils/constants';

// Re-export for backwards compatibility
export type { UserRole };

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
  activeInterface: 'primary' | 'teacher';  // Dual-role kullanıcılar için aktif arayüz
}

// ════════════════════════════════════════════════════════════════════════════
// LOGIN
// ════════════════════════════════════════════════════════════════════════════

/**
 * Login credentials
 * Zero Trust: Sadece email + password, fingerprint YOK
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Login response
 * Backend: AuthResponseWithDeviceDto
 * Öğrenciler: WebAuthn assertion/registration options döner
 * Öğretmen/Admin: Doğrudan JWT döner
 */
export interface LoginResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
  /** İlk giriş şifre değişim zorunluluğu (seed kullanıcılar) */
  forcePasswordChange?: boolean;
  /** WebAuthn doğrulama/kayıt gerekiyor mu (sadece öğrenciler) */
  webAuthnRequired?: boolean;
  /** Kullanıcının WebAuthn kaydı var mı */
  webAuthnRegistered?: boolean;
  /** WebAuthn assertion options JSON (credential varsa — doğrulama) */
  assertionOptionsJson?: string;
  /** WebAuthn registration options JSON (credential yoksa — kayıt) */
  registrationOptionsJson?: string;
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
  userType?: string;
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
// WEBAUTHN LOGIN TYPES
// ════════════════════════════════════════════════════════════════════════════

/**
 * WebAuthn assertion doğrulama isteği
 * POST /api/auth/verify-webauthn
 */
export interface VerifyWebAuthnData {
  email: string;
  assertionResponseJson: string;
}

/**
 * WebAuthn cihaz kaydı isteği (login akışı)
 * POST /api/auth/register-device
 */
export interface RegisterDeviceData {
  email: string;
  attestationResponseJson: string;
  deviceName?: string;
}

/**
 * WebAuthn result — verify-webauthn ve register-device yanıtı
 */
export interface WebAuthnLoginResult {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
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

  // External Auth (WebAuthn login gibi harici token/user set etme)
  setAuthFromExternal: (token: string, user: User) => void;

  // Navigation Bridge
  setNavigate: (navigate: (path: string) => void) => void;

  // Interface Switching (dual-role kullanıcılar için)
  setActiveInterface: (mode: 'primary' | 'teacher') => void;
}

