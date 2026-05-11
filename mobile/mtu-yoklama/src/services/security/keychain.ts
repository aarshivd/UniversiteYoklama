import * as Keychain from 'react-native-keychain';

const TOKEN_SERVICE = 'edu.mtu.yoklama.token';
const TOKEN_USER = 'access-token';

export interface StoredToken {
  accessToken: string;
  expiresAt?: number;
}

export const keychainService = {
  async saveToken(token: string, expiresAt?: number): Promise<void> {
    const payload = JSON.stringify({ accessToken: token, expiresAt });
    await Keychain.setGenericPassword(TOKEN_USER, payload, {
      service: TOKEN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },

  async loadToken(): Promise<StoredToken | null> {
    try {
      const credentials = await Keychain.getGenericPassword({ service: TOKEN_SERVICE });
      if (!credentials || !credentials.password) return null;
      const parsed = JSON.parse(credentials.password) as StoredToken;
      if (!parsed.accessToken) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  async clearToken(): Promise<void> {
    try {
      await Keychain.resetGenericPassword({ service: TOKEN_SERVICE });
    } catch {
      /* yok say */
    }
  },
};
