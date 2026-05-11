import apiClient from './apiClient';
import { generateDPoPProof } from '@/utils/dpopProof';
import { getDeviceTelemetryHeaders } from '@/utils/platformDetection';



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


export const webAuthnApi = {

  
  async getRegisterOptions(deviceName?: string): Promise<WebAuthnOptionsResponse> {
    const { data } = await apiClient.post<{ data: WebAuthnOptionsResponse }>(
      '/webauthn/register/options',
      { deviceName }
    );
    return data.data;
  },

  
  async completeRegister(
    attestationResponseJson: string,
    deviceName?: string
  ): Promise<WebAuthnResult> {
    let telemetryHeaders: Record<string, string> = {};
    try {
      telemetryHeaders = await getDeviceTelemetryHeaders();
    } catch {  }

    const { data } = await apiClient.post<{ data: WebAuthnResult }>(
      '/webauthn/register/complete',
      { attestationResponseJson, deviceName },
      { headers: telemetryHeaders }
    );
    return data.data;
  },


  
  async getLoginOptions(email: string): Promise<WebAuthnOptionsResponse> {
    const { data } = await apiClient.post<{ data: WebAuthnOptionsResponse }>(
      '/webauthn/login/options',
      { email }
    );
    return data.data;
  },

  
  async completeLogin(
    email: string,
    assertionResponseJson: string
  ): Promise<WebAuthnResult> {
    let dpopHeaders: Record<string, string> = {};
    try {
      const baseUrl = apiClient.defaults.baseURL || '';
      const url = `${baseUrl}/webauthn/login/complete`;
      const proof = await generateDPoPProof('POST', url);
      dpopHeaders = { DPoP: proof };
    } catch {
    }

    const { data } = await apiClient.post<{ data: WebAuthnResult }>(
      '/webauthn/login/complete',
      { email, assertionResponseJson },
      { headers: dpopHeaders }
    );
    return data.data;
  },


  
  async getCredentials(): Promise<WebAuthnCredentialList> {
    const { data } = await apiClient.get<{ data: WebAuthnCredentialList }>(
      '/webauthn/credentials'
    );
    return data.data;
  },

  
  async deleteCredential(id: number): Promise<{ success: boolean; message?: string }> {
    const { data } = await apiClient.delete<{ data: { success: boolean; message?: string } }>(
      `/webauthn/credentials/${id}`
    );
    return data.data;
  },
};

export default webAuthnApi;

