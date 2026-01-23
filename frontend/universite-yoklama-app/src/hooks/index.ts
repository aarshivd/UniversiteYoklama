// ════════════════════════════════════════════════════════════════════════════
// HOOKS - Custom React Hooks Barrel Export
// ════════════════════════════════════════════════════════════════════════════

// API hook
export { useApi } from './useApi';
export type { UseApiOptions, UseApiReturn } from './useApi';
// Auto-save hooks
export { useAutoSave, useDraftRestore } from './useAutoSave';
export type { UseAutoSaveOptions, UseAutoSaveReturn } from './useAutoSave';
// Click outside detection hooks
export {
  useClickOutside,
  useClickOutsideMultiple,
  useClickOutsideOrEscape,
} from './useClickOutside';
export type { UseClickOutsideMultipleReturn } from './useClickOutside';
export { useCourses } from './useCourses';
export type { UseCoursesReturn } from './useCourses';
// Debounce and throttle hooks
export {
  useDebounce,
  useDebouncedCallback,
  useThrottledCallback,
  useDebouncedState,
  useDebounceEffect,
} from './useDebounce';
export { useDeviceFingerprint } from './useDeviceFingerprint';
export type { UseDeviceFingerprintReturn } from './useDeviceFingerprint';
// Form validation hooks and helpers
export {
  useFormWithValidation,
  useMultiStepForm,
  getFieldError,
  hasFieldError,
  getFieldProps,
} from './useFormWithValidation';
export type {
  UseFormWithValidationOptions,
  UseFormWithValidationReturn,
  UseMultiStepFormOptions,
  UseMultiStepFormReturn,
} from './useFormWithValidation';
export { useGeolocation } from './useGeolocation';
export type { LocationData, UseGeolocationReturn } from './useGeolocation';
export { useInactivityTimeout } from './useInactivityTimeout';
export type {
  UseInactivityTimeoutReturn,
  UseInactivityTimeoutOptions,
} from './useInactivityTimeout';
// Keyboard shortcut hooks
export {
  useKeyboardShortcut,
  useEscapeKey,
  useEnterKey,
  useSearchShortcut,
  useSaveShortcut,
  useCopyShortcut,
  usePasteShortcut,
  useUndoShortcut,
  useRedoShortcut,
  useArrowKeys,
  useHotkeys,
} from './useKeyboardShortcut';
export type { KeyboardShortcutOptions, KeyCombo } from './useKeyboardShortcut';
// Storage hooks
export { useLocalStorage, useSessionStorage } from './useLocalStorage';
// Media query hooks
export {
  useMediaQuery,
  useIsMobile,
  useIsTablet,
  useIsDesktop,
  useBreakpoint,
  usePrefersColorScheme,
  usePrefersReducedMotion,
  useHover,
  useIsPortrait,
  useIsLandscape,
} from './useMediaQuery';
// Scroll hooks
export {
  useScrollLock,
  useScrollLockToggle,
  usePreventScroll,
  useLockBodyScrollOnMount,
  useScrollPosition,
  useScrollToTop,
  useScrollIntoView,
} from './useScrollLock';
export { useTimer } from './useTimer';
export type { UseTimerReturn } from './useTimer';

// Chart data hooks
export {
  useChartData,
  useFilteredChartData,
  useGroupedChartData,
  useAggregatedChartData,
  useTimeSeriesChartData,
} from './useChartData';
export type {
  UseChartDataOptions,
  UseChartDataResult,
  UseGroupedChartDataResult,
  AggregatedDataPoint,
  TimeSeriesOptions,
} from './useChartData';

// Device status hook
export { useDeviceStatus } from './useDeviceStatus';
export type { UseDeviceStatusReturn } from './useDeviceStatus';

// Faculty detail hooks
export { useFacultyDetail, useFacultiesDetail } from './useFacultyDetail';
export type { UseFacultyDetailReturn, UseFacultiesDetailReturn } from './useFacultyDetail';

// Course sessions hook
export { useCourseSessions } from './useCourseSessions';
export type { UseCourseSessionsReturn } from './useCourseSessions';
