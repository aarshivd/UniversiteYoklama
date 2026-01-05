import type { UserRole } from '@/utils/constants';

// ============================================================================
// USER TYPES
// ============================================================================
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserRole;
  studentNumber?: string;
  facultyId?: number;
  departmentId?: number;
  facultyName?: string;
  departmentName?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  createdDate: string;
  profileImageUrl?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// ============================================================================
// AUTH STATE
// ============================================================================
export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// ============================================================================
// AUTH CONTEXT
// ============================================================================
export interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (data: RegisterData) => Promise<void>;
  refreshToken: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  clearError: () => void;
}

// ============================================================================
// REQUEST/RESPONSE TYPES
// ============================================================================
export interface LoginRequest {
  email: string;
  password: string;
  deviceFingerprint?: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  userType: 'Student' | 'Teacher';
  studentNumber?: string;
  facultyId?: number;
  departmentId?: number;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  data: {
    userId: number;
    email: string;
    requiresVerification: boolean;
  };
}

// ============================================================================
// DEVICE TYPES
// ============================================================================
export interface DeviceInfo {
  fingerprint: string;
  userAgent: string;
  platform: string;
  screenResolution: string;
  timezone: string;
  language: string;
}
