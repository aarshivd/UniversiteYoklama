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
  isActive: boolean;
  forcePasswordChange: boolean;
  createdDate: string;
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
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
  expiresAt?: number;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  studentNumber?: string;
  facultyId: number;
  departmentId: number;
}

export interface VerifyEmailData {
  email: string;
  code: string;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  email: string;
  code: string;
  newPassword: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface Faculty {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  name: string;
  facultyId: number;
}

export interface VerifyWebAuthnData {
  email: string;
  assertionResponseJson: string;
}

export interface RegisterDeviceData {
  email: string;
  attestationResponseJson: string;
  deviceName: string;
}
