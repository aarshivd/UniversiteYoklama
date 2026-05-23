
import type { UserRole } from '@/utils/constants';

export type { UserRole };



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
  createdDate?: string;
  hasActiveDevice?: boolean;
  profileImageUrl?: string;
  profilePhotoUpdatedAt?: string | null;
}


export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
  expiresAt?: number;
}



export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  sessionExpiryWarning: boolean;
  activeInterface: 'primary' | 'teacher';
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

  riskAction?: 'allow' | 'warn' | 'stepUp' | 'block';

  riskScore?: number;

  riskReasons?: string[];

  remainingBackupCodes?: number;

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



export interface Faculty {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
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



export interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  logout: (mode?: 'keep' | 'forget') => Promise<void>;
  register: (data: RegisterData) => Promise<SendCodeResponse>;
  verifyEmail: (data: VerifyEmailData) => Promise<LoginResponse>;

  forgotPassword: (data: ForgotPasswordData) => Promise<SendCodeResponse>;
  verifyResetCode: (email: string, code: string) => Promise<SendCodeResponse>;
  resetPassword: (data: ResetPasswordData) => Promise<LoginResponse>;

  dismissSessionWarning: () => void;
  extendSession: () => void;

  updateUser: (user: Partial<User>) => void;
  clearError: () => void;

  setAuthFromExternal: (token: string, user: User) => void;

  setNavigate: (navigate: (path: string) => void) => void;

  setActiveInterface: (mode: 'primary' | 'teacher') => void;

  tokenVersionMismatch: boolean;
}


