import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { systemSettingsApi } from '@/services/api/systemSettingsApi';

interface FeatureFlags {
  blockAttendance: boolean;
}

interface FeatureFlagsContextValue extends FeatureFlags {
  refreshFlags: () => Promise<void>;
}

const DEFAULT_FLAGS: FeatureFlags = {
  blockAttendance: false,
};

const FeatureFlagsContext = createContext<FeatureFlagsContextValue>({
  ...DEFAULT_FLAGS,
  refreshFlags: async () => {},
});

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlags>(DEFAULT_FLAGS);

  const refreshFlags = useCallback(async () => {
    try {
      const fresh = await systemSettingsApi.getPublicFlags();
      setFlags({
        blockAttendance: fresh['feature.blockAttendance.enabled'] === true,
      });
    } catch {

    }
  }, []);

  useEffect(() => {
    void refreshFlags();
  }, [refreshFlags]);

  const value = useMemo<FeatureFlagsContextValue>(
    () => ({ ...flags, refreshFlags }),
    [flags, refreshFlags]
  );

  return (
    <FeatureFlagsContext.Provider value={value}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlags() {
  return useContext(FeatureFlagsContext);
}

