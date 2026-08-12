import apiClient from './apiClient';
import { generateDPoPProof } from '@services/security/dpopProof';
import { deviceInfoService } from '@services/security/deviceInfo';
import type {
  LoginCredentials,
  LoginResponse,
  RegisterData,
  CheckAvailabilityData,
  SendCodeResponse,
  VerifyEmailData,
  ForgotPasswordData,
  ResetPasswordData,
  ChangePasswordData,
  Faculty,
  Department,
  VerifyWebAuthnData,
  RegisterDeviceData,
  WebAuthnLoginResult,
  DeviceChangeSubmitData,
  DeviceChangeSubmitResult,
  DeviceChangeVerifyResult,
} from '@/types/auth.types';

async function dpopHeaderFor(method: string, path: string): Promise<Record<string, string>> {
  try {
    const baseUrl = apiClient.defaults.baseURL || '';
    const url = `${baseUrl}${path}`;
    const proof = await generateDPoPProof(method.toUpperCase(), url);
    return { DPoP: proof };
  } catch {
    return {};
  }
}

export const authApi = {
  /**
   * POST /api/auth/login — Zero Trust Login.
   * Öğrenciler: WebAuthn assertion/registration options döner.
   * Öğretmen/Admin: doğrudan JWT döner.
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const headers = await dpopHeaderFor('POST', '/auth/login');
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/login',
      { ...credentials, platform: 'mobile' },
      { headers },
    );
    return data.data;
  },

  /**
   * POST /api/auth/login-with-backup-code — Yedek kod ile giriş.
   *
   * Mode'a göre 2 farklı davranış:
   *  - 'temp' (default): Tek seferlik giriş, 1 saatlik JWT, cihaz kayıt YOK.
   *    Arkadaş telefonu / internet kafe gibi geçici erişim için. Eski credential'lar korunur.
   *  - 'rebind': Yeni kalıcı cihaz kaydı (eski WebAuthn'leri deactivate eder, yeni passkey ister).
   *    Eski cihaz kayıp/değişti senaryosu için.
   */
  async loginWithBackupCode(payload: {
    email: string;
    password: string;
    backupCode: string;
    mode?: 'temp' | 'rebind';
  }): Promise<LoginResponse> {
    const headers = await dpopHeaderFor('POST', '/auth/login-with-backup-code');
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/login-with-backup-code',
      { ...payload, platform: 'Mobile', mode: payload.mode ?? 'temp' },
      { headers },
    );
    return data.data;
  },

  /** POST /api/auth/register — admin-only direct registration. */
  async register(registerData: RegisterData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>('/auth/register', registerData);
    return data.data;
  },

  /** POST /api/auth/register/check-availability — şifresiz email/öğrenci no ön kontrol */
  async checkRegistrationAvailability(payload: CheckAvailabilityData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/register/check-availability',
      payload,
    );
    return data.data;
  },

  /** POST /api/auth/register/send-code */
  async sendRegistrationCode(registerData: RegisterData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/register/send-code',
      registerData,
    );
    return data.data;
  },

  /** POST /api/auth/register/verify */
  async verifyEmailAndRegister(verifyData: VerifyEmailData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/register/verify',
      verifyData,
    );
    return data.data;
  },

  /** POST /api/auth/password/forgot */
  async sendPasswordResetCode(forgotData: ForgotPasswordData): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/password/forgot',
      forgotData,
    );
    return data.data;
  },

  /** POST /api/auth/password/verify-code */
  async verifyResetCode(email: string, code: string): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/password/verify-code',
      { email, verificationCode: code },
    );
    return data.data;
  },

  /** POST /api/auth/password/reset */
  async setNewPassword(resetData: ResetPasswordData): Promise<LoginResponse> {
    const { data } = await apiClient.post<{ data: LoginResponse }>(
      '/auth/password/reset',
      resetData,
    );
    return data.data;
  },

  /** GET /api/faculties */
  async getFaculties(): Promise<Faculty[]> {
    const { data } = await apiClient.get<{ data: Faculty[] }>('/faculties');
    return data.data ?? [];
  },

  /** GET /api/faculties/{id}/departments */
  async getDepartments(facultyId: number): Promise<Department[]> {
    const { data } = await apiClient.get<{ data: Department[] }>(
      `/faculties/${facultyId}/departments`,
    );
    return data.data ?? [];
  },

  /** POST /api/auth/change-password */
  async changePassword(body: ChangePasswordData, token?: string): Promise<{ success: boolean; message?: string }> {
    const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
    const { data } = await apiClient.post<{ data: { success: boolean; message?: string } }>(
      '/auth/change-password',
      body,
      config
    );
    return data.data;
  },

  /** POST /api/auth/logout */
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      console.warn('[authApi] Logout request failed:', error);
    }
  },

  /** POST /api/auth/verify-webauthn */
  async verifyWebAuthn(payload: VerifyWebAuthnData): Promise<WebAuthnLoginResult> {
    const headers = await dpopHeaderFor('POST', '/auth/verify-webauthn');
    const { data } = await apiClient.post<{ data: WebAuthnLoginResult }>(
      '/auth/verify-webauthn',
      payload,
      { headers },
    );
    return data.data;
  },

  /** POST /api/auth/register-device — WebAuthn passkey kaydı (login akışı) */
  async registerDevice(payload: RegisterDeviceData): Promise<WebAuthnLoginResult> {
    const dpopHeaders = await dpopHeaderFor('POST', '/auth/register-device');
    // X-Device-Brand/Model/OS/Hardware-Backed/Security-Level — backend
    // AuthController.ExtractDeviceMetadata bu header'ları StudentWebAuthnCredential'a
    // (Phase 1 T1.3) yazar. Best-effort: hata olsa bile kayıt akışını engelleme.
    let telemetryHeaders: Record<string, string> = {};
    try {
      telemetryHeaders = await deviceInfoService.getTelemetryHeaders();
    } catch { /* no-op */ }

    const { data } = await apiClient.post<{ data: WebAuthnLoginResult }>(
      '/auth/register-device',
      payload,
      { headers: { ...dpopHeaders, ...telemetryHeaders } },
    );
    return data.data;
  },

  /** POST /api/auth/device-change/send-code */
  async sendDeviceChangeCode(body: { email: string }): Promise<SendCodeResponse> {
    const { data } = await apiClient.post<{ data: SendCodeResponse }>(
      '/auth/device-change/send-code',
      body,
    );
    return data.data;
  },

  /** POST /api/auth/device-change/verify-code */
  async verifyDeviceChangeCode(body: {
    email: string;
    verificationCode: string;
  }): Promise<DeviceChangeVerifyResult> {
    const { data } = await apiClient.post<{ data: DeviceChangeVerifyResult }>(
      '/auth/device-change/verify-code',
      body,
    );
    return data.data;
  },

  /**
   * POST /api/auth/device-change/submit (multipart)
   * RN FormData: dosya `{uri, name, type}` şeklinde verilir.
   */
  async submitDeviceChangeRequest(
    input: DeviceChangeSubmitData,
  ): Promise<DeviceChangeSubmitResult> {
    const formData = new FormData();
    formData.append('email', input.email);
    formData.append('verifiedToken', input.verifiedToken);
    formData.append('reason', input.reason);
    if (input.newDeviceFingerprint) {
      formData.append('newDeviceFingerprint', input.newDeviceFingerprint);
    }
    if (input.newDeviceName) {
      formData.append('newDeviceName', input.newDeviceName);
    }
    if (input.document) {
      formData.append('document', {
        uri: input.document.uri,
        name: input.document.name,
        type: input.document.type,
      } as unknown as Blob);
    }

    const { data } = await apiClient.post<{ data: DeviceChangeSubmitResult }>(
      '/auth/device-change/submit',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data;
  },
};

export default authApi;
