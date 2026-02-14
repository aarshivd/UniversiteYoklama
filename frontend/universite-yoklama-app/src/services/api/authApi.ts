import apiClient from './apiClient';
import type {
  LoginCredentials,
  LoginResponse,
  RegisterData,
  SendCodeResponse,
  VerifyEmailData,
  ForgotPasswordData,
  ResetPasswordData,
  Faculty,
  Department,
  DeviceChangeSendCodeData,
  DeviceChangeVerifyCodeData,
  DeviceChangeVerifyResponse,
  DeviceChangeSubmitData,
  DeviceChangeSubmitResponse,
} from '@/types/auth.types';

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH API - Authentication Endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const authApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // LOGIN - POST /api/auth/login
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Login user with email and password
   * For students: deviceFingerprint is REQUIRED
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/login',
      credentials
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // REGISTER - Direct registration (for admin bulk import)
  // POST /api/auth/register
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Direct user registration (admin only)
   * This endpoint is deprecated for public use but may still work for admin bulk operations
   * For normal registration, use sendRegistrationCode + verifyEmailAndRegister
   */
  async register(registerData: RegisterData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/register',
      registerData
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // REGISTER - Step 1: Send verification code
  // POST /api/auth/register/send-code
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Send verification code to email for registration
   */
  async sendRegistrationCode(registerData: RegisterData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/register/send-code',
      registerData
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // REGISTER - Step 2: Verify email and complete registration
  // POST /api/auth/register/verify
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Verify email code and complete registration
   * Returns auth token and user data on success
   */
  async verifyEmailAndRegister(verifyData: VerifyEmailData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/register/verify',
      verifyData
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET - Step 1: Send reset code to email
  // POST /api/auth/password/forgot
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Send password reset code to email
   */
  async sendPasswordResetCode(forgotData: ForgotPasswordData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/password/forgot',
      forgotData
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET - Step 2: Verify reset code
  // POST /api/auth/password/verify-code
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Verify password reset code
   */
  async verifyResetCode(email: string, code: string): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/password/verify-code',
      { email, verificationCode: code }
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET - Step 3: Set new password
  // POST /api/auth/password/reset
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Set new password after verification
   */
  async setNewPassword(resetData: ResetPasswordData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/password/reset',
      resetData
    );
    return data.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // GET FACULTIES - GET /api/faculties
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Get all active faculties for registration
   */
  async getFaculties(): Promise<Faculty[]> {
    const { data } = await apiClient.get<{ data: Faculty[] }>('/faculties');
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // GET DEPARTMENTS - GET /api/departments?facultyId={id}
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Get departments by faculty ID for registration
   */
  async getDepartments(facultyId: number): Promise<Department[]> {
    const { data } = await apiClient.get<{ data: Department[] }>(
      `/departments?facultyId=${facultyId}`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // CHANGE PASSWORD - POST /api/auth/password/change
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Change password for authenticated user
   * Requires current password verification
   */
  async changePassword(data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; message?: string }> {
    const { data: response } = await apiClient.post<{
      data: { success: boolean; message?: string };
    }>('/auth/password/change', data);
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // LOGOUT - POST /api/auth/logout (Optional - can be client-side only)
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Logout user (server-side token invalidation if supported)
   */
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      // Ignore logout errors - client-side cleanup is sufficient
      console.warn('[authApi] Logout request failed:', error);
    }
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEVICE CHANGE - Step 1: Send verification code
  // POST /api/auth/device-change/send-code
  // ─────────────────────────────────────────────────────────────────────────────
  async sendDeviceChangeCode(data: DeviceChangeSendCodeData): Promise<SendCodeResponse> {
    const { data: response } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/device-change/send-code',
      data
    );
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEVICE CHANGE - Step 2: Verify code
  // POST /api/auth/device-change/verify-code
  // ─────────────────────────────────────────────────────────────────────────────
  async verifyDeviceChangeCode(data: DeviceChangeVerifyCodeData): Promise<DeviceChangeVerifyResponse> {
    const { data: response } = await apiClient.post<{ data: DeviceChangeVerifyResponse }>(
      '/auth/device-change/verify-code',
      data
    );
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEVICE CHANGE - Step 3: Submit request
  // POST /api/auth/device-change/submit
  // ─────────────────────────────────────────────────────────────────────────────
  async submitDeviceChangeRequest(data: DeviceChangeSubmitData): Promise<DeviceChangeSubmitResponse> {
    const { data: response } = await apiClient.post<{ data: DeviceChangeSubmitResponse }>(
      '/auth/device-change/submit',
      data
    );
    return response.data;
  },
};

export default authApi;
