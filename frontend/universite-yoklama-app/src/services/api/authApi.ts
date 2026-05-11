import apiClient from './apiClient';
import { generateDPoPProof } from '@/utils/dpopProof';
import { getDeviceTelemetryHeaders } from '@/utils/platformDetection';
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


export const authApi = {
  
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/login`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {
    }

    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/login',
      { ...credentials, platform: 'web' },
      { headers: dpopHeaders }
    );
    return data.data;
  },

  
  async loginWithBackupCode(payload: {
    email: string;
    password: string;
    backupCode: string;
    mode?: 'temp' | 'rebind';
  }): Promise<LoginResponse> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/login-with-backup-code`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {
    }

    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/login-with-backup-code',
      { ...payload, platform: 'Web', mode: payload.mode ?? 'temp' },
      { headers: dpopHeaders }
    );
    return data.data;
  },

  
  async register(registerData: RegisterData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/register',
      registerData
    );
    return data.data;
  },

  
  async sendRegistrationCode(registerData: RegisterData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/register/send-code',
      registerData
    );
    return data.data;
  },

  
  async verifyEmailAndRegister(verifyData: VerifyEmailData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/register/verify',
      verifyData
    );
    return data.data;
  },

  
  async sendPasswordResetCode(forgotData: ForgotPasswordData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/password/forgot',
      forgotData
    );
    return data.data;
  },

  
  async verifyResetCode(email: string, code: string): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/password/verify-code',
      { email, verificationCode: code }
    );
    return data.data;
  },

  
  async setNewPassword(resetData: ResetPasswordData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/password/reset',
      resetData
    );
    return data.data;
  },

  
  async getFaculties(): Promise<Faculty[]> {
    const { data } = await apiClient.get<{ data: Faculty[] }>('/faculties');
    return data.data || [];
  },

  
  async getDepartments(facultyId: number): Promise<Department[]> {
    const { data } = await apiClient.get<{ data: Department[] }>(
      `/faculties/${facultyId}/departments`
    );
    return data.data || [];
  },

  
  async changePassword(data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; message?: string }> {
    const { data: response } = await apiClient.post<{
      data: { success: boolean; message?: string };
    }>('/auth/change-password', data);
    return response.data;
  },

  
  async logout(mode: 'keep' | 'forget' = 'keep'): Promise<void> {
    try {
      await apiClient.post(`/auth/logout?mode=${mode}`);
    } catch (error) {
      console.warn('[authApi] Logout request failed:', error);
    }
  },

  async verifyWebAuthn(data: VerifyWebAuthnData): Promise<WebAuthnLoginResult> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/verify-webauthn`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {  }

    const { data: response } = await apiClient.post<{ data: WebAuthnLoginResult }>(
      '/auth/verify-webauthn',
      data,
      { headers: dpopHeaders }
    );
    return response.data;
  },

  async sendDeviceChangeCode(data: { email: string }): Promise<SendCodeResponse> {
    const { data: response } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/device-change/send-code',
      data
    );
    return response.data;
  },

  async verifyDeviceChangeCode(data: {
    email: string;
    verificationCode: string;
  }): Promise<{
    success: boolean;
    message?: string;
    verifiedToken?: string;
    email?: string;
    quota?: {
      requestsThisSemester: number;
      maxRequestsPerSemester: number;
      remaining: number;
      canCreateRequest: boolean;
      currentSemesterName?: string;
    };
  }> {
    const { data: response } = await apiClient.post<{
      data: {
        success: boolean;
        message?: string;
        verifiedToken?: string;
        email?: string;
        quota?: {
          requestsThisSemester: number;
          maxRequestsPerSemester: number;
          remaining: number;
          canCreateRequest: boolean;
          currentSemesterName?: string;
        };
      };
    }>('/auth/device-change/verify-code', data);
    return response.data;
  },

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

  async registerDevice(data: RegisterDeviceData): Promise<WebAuthnLoginResult> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/auth/register-device`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {  }

    let telemetryHeaders: Record<string, string> = {};
    try {
      telemetryHeaders = await getDeviceTelemetryHeaders();
    } catch {  }

    const { data: response } = await apiClient.post<{ data: WebAuthnLoginResult }>(
      '/auth/register-device',
      data,
      { headers: { ...dpopHeaders, ...telemetryHeaders } }
    );
    return response.data;
  },
};

export default authApi;

