import apiClient from './apiClient';
import { generateDPoPProof } from '@/utils/dpopProof';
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
  VerifyWebAuthnData,
  RegisterDeviceData,
  WebAuthnLoginResult,
} from '@/types/auth.types';

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH API - Authentication Endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const authApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // LOGIN - POST /api/auth/login
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Zero Trust Login:
   * Öğrenciler → WebAuthn assertion/registration options döner
   * Öğretmen/Admin → Doğrudan JWT döner
   * DPoP proof header eklenir (henüz token yok, key binding için)
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    // Login'de henüz token yok ama DPoP proof gönderilir
    // Server JWK thumbprint'i çıkarıp JWT'ye cnf.jkt olarak gömer
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/login`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {
      // DPoP oluşturulamazsa devam et
    }

    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/login',
      { ...credentials, platform: 'web' },
      { headers: dpopHeaders }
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
  // GET DEPARTMENTS - GET /api/faculties/{facultyId}/departments (AllowAnonymous)
  // ─────────────────────────────────────────────────────────────────────────────
  /**
   * Get departments by faculty ID for registration
   */
  async getDepartments(facultyId: number): Promise<Department[]> {
    const { data } = await apiClient.get<{ data: Department[] }>(
      `/faculties/${facultyId}/departments`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // CHANGE PASSWORD - POST /api/auth/change-password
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
    }>('/auth/change-password', data);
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
  // WEBAUTHN VERIFY - POST /api/auth/verify-webauthn
  // WebAuthn assertion doğrulama (kayıtlı cihazdan giriş)
  // ─────────────────────────────────────────────────────────────────────────────
  async verifyWebAuthn(data: VerifyWebAuthnData): Promise<WebAuthnLoginResult> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/verify-webauthn`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch { /* DPoP oluşturulamazsa devam et */ }

    const { data: response } = await apiClient.post<{ data: WebAuthnLoginResult }>(
      '/auth/verify-webauthn',
      data,
      { headers: dpopHeaders }
    );
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEVICE CHANGE - Step 1: Send OTP to email
  // POST /api/auth/device-change/send-code
  // ─────────────────────────────────────────────────────────────────────────────
  async sendDeviceChangeCode(data: { email: string }): Promise<SendCodeResponse> {
    const { data: response } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/device-change/send-code',
      data
    );
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEVICE CHANGE - Step 2: Verify OTP code
  // POST /api/auth/device-change/verify-code
  // ─────────────────────────────────────────────────────────────────────────────
  async verifyDeviceChangeCode(data: {
    email: string;
    verificationCode: string;
  }): Promise<{ success: boolean; message?: string; verifiedToken?: string; email?: string }> {
    const { data: response } = await apiClient.post<{
      data: { success: boolean; message?: string; verifiedToken?: string; email?: string };
    }>('/auth/device-change/verify-code', data);
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEVICE CHANGE - Step 3: Submit request (multipart for optional document)
  // POST /api/auth/device-change/submit
  // ─────────────────────────────────────────────────────────────────────────────
  async submitDeviceChangeRequest(data: {
    email: string;
    verifiedToken: string;
    reason: string;
    document?: File;
  }): Promise<{ success: boolean; message?: string; requestId?: number }> {
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('verifiedToken', data.verifiedToken);
    formData.append('reason', data.reason);
    if (data.document) formData.append('document', data.document);

    const { data: response } = await apiClient.post<{
      data: { success: boolean; message?: string; requestId?: number };
    }>('/auth/device-change/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // WEBAUTHN REGISTER DEVICE - POST /api/auth/register-device
  // Login akışında yeni cihaz kaydı
  // ─────────────────────────────────────────────────────────────────────────────
  async registerDevice(data: RegisterDeviceData): Promise<WebAuthnLoginResult> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/register-device`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch { /* DPoP oluşturulamazsa devam et */ }

    const { data: response } = await apiClient.post<{ data: WebAuthnLoginResult }>(
      '/auth/register-device',
      data,
      { headers: dpopHeaders }
    );
    return response.data;
  },
};

export default authApi;
