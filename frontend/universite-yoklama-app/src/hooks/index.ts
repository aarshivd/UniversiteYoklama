
export { useApi } from './useApi';
export type { UseApiOptions, UseApiReturn } from './useApi';
export { useAutoSave, useDraftRestore } from './useAutoSave';
export type { UseAutoSaveOptions, UseAutoSaveReturn } from './useAutoSave';
export {
  useClickOutside,
  useClickOutsideMultiple,
  useClickOutsideOrEscape,
} from './useClickOutside';
export type { UseClickOutsideMultipleReturn } from './useClickOutside';
export { useCourses } from './useCourses';
export type { UseCoursesReturn } from './useCourses';
export {
  useDebounce,
  useDebouncedCallback,
  useThrottledCallback,
  useDebouncedState,
  useDebounceEffect,
} from './useDebounce';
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
export { useLocalStorage, useSessionStorage } from './useLocalStorage';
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

export { useDeviceStatus } from './useDeviceStatus';
export type { UseDeviceStatusReturn } from './useDeviceStatus';

export { useFacultyDetail, useFacultiesDetail } from './useFacultyDetail';
export type { UseFacultyDetailReturn, UseFacultiesDetailReturn } from './useFacultyDetail';

export { useCourseSessions } from './useCourseSessions';
export type { UseCourseSessionsReturn } from './useCourseSessions';

export { useFormatters } from './useFormatters';

