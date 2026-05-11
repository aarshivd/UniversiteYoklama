import { create } from 'zustand';

interface SettingsState {
  ianaId: string;
  offsetString: string;
  offsetHours: number;
  setTimezone: (ianaId: string, offsetString: string, offsetHours: number) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  ianaId: 'Europe/Istanbul',
  offsetString: '+03:00',
  offsetHours: 3,
  setTimezone: (ianaId, offsetString, offsetHours) =>
    set({ ianaId, offsetString, offsetHours }),
}));
