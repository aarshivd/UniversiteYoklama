import { create } from 'zustand';

interface FeatureFlagsState {
  blockAttendance: boolean;
  /** T+4.14: Min supported app build version (Android versionCode / iOS CFBundleVersion). 0 → gate disabled. */
  minSupportedAndroidBuild: number;
  minSupportedIosBuild: number;
  initialized: boolean;
  setFlags: (flags: {
    blockAttendance?: boolean;
    minSupportedAndroidBuild?: number;
    minSupportedIosBuild?: number;
  }) => void;
  setInitialized: (value: boolean) => void;
}

export const useFeatureFlagsStore = create<FeatureFlagsState>((set) => ({
  blockAttendance: false,
  minSupportedAndroidBuild: 0,
  minSupportedIosBuild: 0,
  initialized: false,
  setFlags: (flags) =>
    set((state) => ({
      blockAttendance: flags.blockAttendance ?? state.blockAttendance,
      minSupportedAndroidBuild: flags.minSupportedAndroidBuild ?? state.minSupportedAndroidBuild,
      minSupportedIosBuild: flags.minSupportedIosBuild ?? state.minSupportedIosBuild,
    })),
  setInitialized: (value) => set({ initialized: value }),
}));
