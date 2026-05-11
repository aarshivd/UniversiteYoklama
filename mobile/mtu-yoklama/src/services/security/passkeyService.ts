import { Passkey } from 'react-native-passkey';
import type { PasskeyCreateRequest, PasskeyGetRequest } from 'react-native-passkey';
import { authApi } from '@services/api/authApi';
import { webAuthnApi } from '@services/api/webAuthnApi';
import type { WebAuthnLoginResult } from '@/types/auth.types';
import type { WebAuthnResult } from '@services/api/webAuthnApi';

/**
 * Register a new passkey using server-provided registration options.
 * Called from DeviceBindingScreen when backend returns registrationOptionsJson.
 */
export async function registerWithOptions(
  email: string,
  registrationOptionsJson: string,
): Promise<WebAuthnLoginResult> {
  const options: PasskeyCreateRequest = JSON.parse(registrationOptionsJson);
  const result = await Passkey.createPlatformKey(options);
  const attestationResponseJson = JSON.stringify(result);
  return authApi.registerDevice({ email, attestationResponseJson });
}

/**
 * Authenticate with an existing passkey using server-provided assertion options.
 * Called from LoginScreen when backend returns assertionOptionsJson.
 */
export async function authenticateWithOptions(
  email: string,
  assertionOptionsJson: string,
): Promise<WebAuthnResult> {
  const options: PasskeyGetRequest = JSON.parse(assertionOptionsJson);
  const result = await Passkey.getPlatformKey(options);
  const assertionResponseJson = JSON.stringify(result);
  return webAuthnApi.completeLogin(email, assertionResponseJson);
}

export const passkeyService = { registerWithOptions, authenticateWithOptions };
export default passkeyService;
