import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { systemSettingsApi, type CurrentTimezoneInfo } from '@/services/api/systemSettingsApi';

const FALLBACK: CurrentTimezoneInfo = {
  ianaId: 'Europe/Istanbul',
  windowsId: 'Turkey Standard Time',
  offsetHours: 3,
  offsetString: '+03:00',
};

interface TimezoneContextValue extends CurrentTimezoneInfo {
  parseApiDate: (dateStr: string) => Date;
  refreshTimezone: () => Promise<void>;
}

const TimezoneContext = createContext<TimezoneContextValue>({
  ...FALLBACK,
  parseApiDate: (s) => new Date(s),
  refreshTimezone: async () => {},
});

export function TimezoneProvider({ children }: { children: ReactNode }) {
  const [tz, setTz] = useState<CurrentTimezoneInfo>(FALLBACK);

  const refreshTimezone = useCallback(async () => {
    try {
      const fresh = await systemSettingsApi.getCurrentTimezone();
      setTz(fresh);
    } catch {

    }
  }, []);

  useEffect(() => {
    void refreshTimezone();
  }, [refreshTimezone]);

  const parseApiDate = useCallback(
    (dateStr: string): Date => {
      if (dateStr && !dateStr.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(dateStr)) {
        return new Date(dateStr + tz.offsetString);
      }
      return new Date(dateStr);
    },
    [tz.offsetString]
  );

  const value = useMemo<TimezoneContextValue>(
    () => ({ ...tz, parseApiDate, refreshTimezone }),
    [tz, parseApiDate, refreshTimezone]
  );

  return (
    <TimezoneContext.Provider value={value}>
      {children}
    </TimezoneContext.Provider>
  );
}

export function useTimezone() {
  return useContext(TimezoneContext);
}

