import apiClient from './apiClient';
import { generateDPoPProof } from '@services/security/dpopProof';

export interface WebAuthnOptionsResponse {
  success: boolean;
  message?: string;
  optionsJson?: string;
}

export interface WebAuthnCredential {
  id: number;
  credentialIdBase64: string;
  deviceName?: string;
  credentialType: string;
  transports?: string;
  isActive: boolean;
  registeredAt: string;
  lastUsedAt: string;
  aaGuid: string;
}

export interface WebAuthnCredentialList {
  credentials: WebAuthnCredential[];
  totalCount: number;
  hasWebAuthn: boolean;
}

export interface WebAuthnUserSummary {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: string;
  studentNumber?: string;
  isEmailVerified: boolean;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
}

export interface WebAuthnResult {
  success: boolean;
  message?: string;
  token?: string;
  user?: WebAuthnUserSummary;
  credential?: WebAuthnCredential;
}

export const webAuthnApi = {
  /** POST /api/webauthn/register/options — authenticated (student) */
  async getRegisterOptions(deviceName?: string): Promise<WebAuthnOptionsResponse> {
    const { data } = await apiClient.post<{ data: WebAuthnOptionsResponse }>(
      '/webauthn/register/options',
      { deviceName },
    );
    return data.data;
  },

  /** POST /api/webauthn/register/complete — authenticated (student) */
  async completeRegister(
    attestationResponseJson: string,
    deviceName?: string,
  ): Promise<WebAuthnResult> {
    const { data } = await apiClient.post<{ data: WebAuthnResult }>(
      '/webauthn/register/complete',
      { attestationResponseJson, deviceName },
    );
    return data.data;
  },

  /** POST /api/webauthn/login/options — anonymous */
  async getLoginOptions(email: string): Promise<WebAuthnOptionsResponse> {
    const { data } = await apiClient.post<{ data: WebAuthnOptionsResponse }>(
      '/webauthn/login/options',
      { email },
    );
    return data.data;
  },

  /**
   * POST /api/webauthn/login/complete — anonymous
   * DPoP proof gönderilir (henüz token yok, key binding için).
   */
  async completeLogin(email: string, assertionResponseJson: string): Promise<WebAuthnResult> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/webauthn/login/complete`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {
      /* ignore — Bearer fallback */
    }

    const { data } = await apiClient.post<{ data: WebAuthnResult }>(
      '/webauthn/login/complete',
      { email, assertionResponseJson },
      { headers: dpopHeaders },
    );
    return data.data;
  },

  /** GET /api/webauthn/credentials — authenticated */
  async getCredentials(): Promise<WebAuthnCredentialList> {
    const { data } = await apiClient.get<{ data: WebAuthnCredentialList }>(
      '/webauthn/credentials',
    );
    return data.data;
  },

  /** DELETE /api/webauthn/credentials/{id} — authenticated */
  async deleteCredential(id: number): Promise<{ success: boolean; message?: string }> {
    const { data } = await apiClient.delete<{ data: { success: boolean; message?: string } }>(
      `/webauthn/credentials/${id}`,
    );
    return data.data;
  },
};

export default webAuthnApi;
