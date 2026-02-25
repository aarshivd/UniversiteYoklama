import apiClient from './apiClient';
import { generateDPoPProof } from '@/utils/dpopProof';

// ═══════════════════════════════════════════════════════════════════════════════
// WEBAUTHN API - FIDO2 Biyometrik Doğrulama Endpoints
// Backend: WebAuthnController karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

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

export interface WebAuthnResult {
  success: boolean;
  message?: string;
  token?: string;
  user?: {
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
  };
  credential?: WebAuthnCredential;
}

// ─────────────────────────────────────────────────────────────────────────────
// API
// ─────────────────────────────────────────────────────────────────────────────

export const webAuthnApi = {
  // ─── REGISTRATION ─────────────────────────────────────────────────────────

  /**
   * Registration options al (Authenticated - Student)
   * POST /api/webauthn/register/options
   */
  async getRegisterOptions(deviceName?: string): Promise<WebAuthnOptionsResponse> {
    const { data } = await apiClient.post<{ data: WebAuthnOptionsResponse }>(
      '/webauthn/register/options',
      { deviceName }
    );
    return data.data;
  },

  /**
   * Registration tamamla - attestation gönder
   * POST /api/webauthn/register/complete
   */
  async completeRegister(
    attestationResponseJson: string,
    deviceName?: string
  ): Promise<WebAuthnResult> {
    const { data } = await apiClient.post<{ data: WebAuthnResult }>(
      '/webauthn/register/complete',
      { attestationResponseJson, deviceName }
    );
    return data.data;
  },

  // ─── AUTHENTICATION (LOGIN) ───────────────────────────────────────────────

  /**
   * Login options al (Anonymous)
   * POST /api/webauthn/login/options
   */
  async getLoginOptions(email: string): Promise<WebAuthnOptionsResponse> {
    const { data } = await apiClient.post<{ data: WebAuthnOptionsResponse }>(
      '/webauthn/login/options',
      { email }
    );
    return data.data;
  },

  /**
   * Login tamamla - assertion gönder
   * DPoP proof header eklenir (henüz token yok, sadece key binding için)
   * POST /api/webauthn/login/complete
   */
  async completeLogin(
    email: string,
    assertionResponseJson: string
  ): Promise<WebAuthnResult> {
    // Login-complete'te henüz token yok ama DPoP proof gönderilir
    // Server JWK thumbprint'i çıkarıp JWT'ye cnf.jkt olarak gömer
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/webauthn/login/complete`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {
      // DPoP oluşturulamazsa devam et (Bearer uyumluluk)
    }

    const { data } = await apiClient.post<{ data: WebAuthnResult }>(
      '/webauthn/login/complete',
      { email, assertionResponseJson },
      { headers: dpopHeaders }
    );
    return data.data;
  },

  // ─── CREDENTIAL MANAGEMENT ────────────────────────────────────────────────

  /**
   * Kayıtlı credential'ları listele (Authenticated - Student)
   * GET /api/webauthn/credentials
   */
  async getCredentials(): Promise<WebAuthnCredentialList> {
    const { data } = await apiClient.get<{ data: WebAuthnCredentialList }>(
      '/webauthn/credentials'
    );
    return data.data;
  },

  /**
   * Credential sil (Authenticated - Student)
   * DELETE /api/webauthn/credentials/{id}
   */
  async deleteCredential(id: number): Promise<{ success: boolean; message?: string }> {
    const { data } = await apiClient.delete<{ data: { success: boolean; message?: string } }>(
      `/webauthn/credentials/${id}`
    );
    return data.data;
  },
};

export default webAuthnApi;
