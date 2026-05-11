import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createMmkvStorage } from './persistStorage';
import { keychainService } from '@services/security/keychain';
import { unregisterPushNotifications } from '@services/security/pushService';
import type { User } from '@/types/auth.types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  expiresAt: number | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  setSession: (user: User, accessToken: string, expiresAt?: number) => Promise<void>;
  setUser: (user: User | null) => void;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      expiresAt: null,
      isAuthenticated: false,
      isHydrating: true,

      async setSession(user, accessToken, expiresAt) {
        await keychainService.saveToken(accessToken, expiresAt);
        set({
          user,
          accessToken,
          expiresAt: expiresAt ?? null,
          isAuthenticated: true,
        });
      },

      setUser(user) {
        set({ user, isAuthenticated: !!user && !!get().accessToken });
      },

      async hydrate() {
        const stored = await keychainService.loadToken();
        if (stored) {
          const expired = stored.expiresAt ? Date.now() >= stored.expiresAt : false;
          if (!expired) {
            set({
              accessToken: stored.accessToken,
              expiresAt: stored.expiresAt ?? null,
              isAuthenticated: !!get().user,
            });
          } else {
            await keychainService.clearToken();
          }
        }
        set({ isHydrating: false });
      },

      async logout() {
        // DPoP key cihazın kalıcı kimliğidir (Secure Enclave / Android Keystore).
        // Logout'ta SADECE access token + state silinir. Key yalnızca açık
        // "cihaz değişikliği" intent'i ile silinir (bkz. DeviceChangeRequest akışı).
        // Push token backend'de pasifleştirilir (best-effort).
        await unregisterPushNotifications();
        await keychainService.clearToken();
        set({
          user: null,
          accessToken: null,
          expiresAt: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'auth-store',
      storage: createMmkvStorage(),
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
