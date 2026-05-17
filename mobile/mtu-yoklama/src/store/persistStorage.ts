import { createMMKV } from 'react-native-mmkv';
import type { PersistStorage, StorageValue } from 'zustand/middleware';

const ENV_KEY = process.env.EXPO_PUBLIC_MMKV_KEY;
if (!__DEV__ && (!ENV_KEY || ENV_KEY.length < 16)) {
  throw new Error(
    '[Security] EXPO_PUBLIC_MMKV_KEY env var production build için zorunlu (min 16 char). EAS secret olarak set edin.',
  );
}
const MMKV_ENCRYPTION_KEY = ENV_KEY ?? 'mtu-yk-dev-only-key-not-for-prod';

let _storage: ReturnType<typeof createMMKV> | null = null;
function getStorage() {
  if (!_storage) {
    _storage = createMMKV({ id: 'app-storage', encryptionKey: MMKV_ENCRYPTION_KEY });
  }
  return _storage;
}

export function createMmkvStorage<T>(): PersistStorage<T> {
  return {
    getItem: (name) => {
      const value = getStorage().getString(name);
      if (value === undefined) return null;
      try {
        return JSON.parse(value) as StorageValue<T>;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      getStorage().set(name, JSON.stringify(value));
    },
    removeItem: (name) => {
      getStorage().remove(name);
    },
  };
}

export const appStorage = new Proxy({} as ReturnType<typeof createMMKV>, {
  get: (_, prop) => {
    const value = Reflect.get(getStorage(), prop);
    return typeof value === 'function' ? value.bind(getStorage()) : value;
  },
});
