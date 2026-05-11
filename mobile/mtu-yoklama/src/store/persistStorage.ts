import { createMMKV } from 'react-native-mmkv';
import type { PersistStorage, StorageValue } from 'zustand/middleware';

// MMKV encryption key — root cihazda dosya dump'ına karşı koruma.
// Production build'lerde EXPO_PUBLIC_MMKV_KEY zorunlu (EAS secret üzerinden enjekte edilir);
// dev'de fallback string'e izin verilir. Prod'da env var yoksa app boot fail eder.
const ENV_KEY = process.env.EXPO_PUBLIC_MMKV_KEY;
if (!__DEV__ && (!ENV_KEY || ENV_KEY.length < 16)) {
  throw new Error(
    '[Security] EXPO_PUBLIC_MMKV_KEY env var production build için zorunlu (min 16 char). EAS secret olarak set edin.',
  );
}
const MMKV_ENCRYPTION_KEY = ENV_KEY ?? 'mtu-yk-dev-only-key-not-for-prod';

const storage = createMMKV({
  id: 'app-storage',
  encryptionKey: MMKV_ENCRYPTION_KEY,
});

export function createMmkvStorage<T>(): PersistStorage<T> {
  return {
    getItem: (name) => {
      const value = storage.getString(name);
      if (value === undefined) return null;
      try {
        return JSON.parse(value) as StorageValue<T>;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      storage.set(name, JSON.stringify(value));
    },
    removeItem: (name) => {
      storage.remove(name);
    },
  };
}

export const appStorage = storage;
