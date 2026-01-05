import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

// ============================================================================
// USE DEBOUNCE HOOK
// ============================================================================
/**
 * Debounce a value - delays updating the value until after wait time
 * @param value - Value to debounce
 * @param delay - Delay in milliseconds
 * @returns Debounced value
 */
export function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set timeout to update debounced value after delay
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup timeout on value or delay change
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// ============================================================================
// USE DEBOUNCED CALLBACK HOOK
// ============================================================================
/**
 * Debounce a callback function
 * @param callback - Function to debounce
 * @param delay - Delay in milliseconds
 * @param deps - Dependency array for the callback
 * @returns Debounced callback
 */
export function useDebouncedCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delay: number = 500,
  deps: React.DependencyList = []
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);

  // Update callback ref when it changes
  useEffect(() => {
    callbackRef.current = callback;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callback, ...deps]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Parameters<T>) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    },
    [delay]
  );
}

// ============================================================================
// USE THROTTLE HOOK
// ============================================================================
/**
 * Throttle a callback function - limits execution to once per delay
 * @param callback - Function to throttle
 * @param delay - Delay in milliseconds
 * @param deps - Dependency array for the callback
 * @returns Throttled callback
 */
export function useThrottledCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delay: number = 500,
  deps: React.DependencyList = []
): (...args: Parameters<T>) => void {
  const lastRanRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);

  // Update callback ref when it changes
  useEffect(() => {
    callbackRef.current = callback;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callback, ...deps]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();

      if (now - lastRanRef.current >= delay) {
        // Execute immediately if enough time has passed
        callbackRef.current(...args);
        lastRanRef.current = now;
      } else {
        // Schedule execution for later
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(
          () => {
            callbackRef.current(...args);
            lastRanRef.current = Date.now();
          },
          delay - (now - lastRanRef.current)
        );
      }
    },
    [delay]
  );
}

// ============================================================================
// USE DEBOUNCED STATE HOOK
// ============================================================================
/**
 * State with debounced setter
 * @param initialValue - Initial state value
 * @param delay - Delay in milliseconds
 * @returns [currentValue, debouncedValue, setValue, setValueImmediate]
 */
export function useDebouncedState<T>(
  initialValue: T,
  delay: number = 500
): [T, T, (value: T) => void, (value: T) => void] {
  const [currentValue, setCurrentValue] = useState<T>(initialValue);
  const debouncedValue = useDebounce(currentValue, delay);

  // Debounced setter
  const setValue = useCallback((value: T) => {
    setCurrentValue(value);
  }, []);

  // Immediate setter (bypasses debounce)
  const setValueImmediate = useCallback((value: T) => {
    setCurrentValue(value);
  }, []);

  return [currentValue, debouncedValue, setValue, setValueImmediate];
}

// ============================================================================
// USE DEBOUNCE EFFECT HOOK
// ============================================================================
/**
 * Run an effect with debounced dependencies
 * @param effect - Effect function to run
 * @param deps - Dependencies to debounce
 * @param delay - Delay in milliseconds
 */
export function useDebounceEffect(
  effect: () => void | (() => void),
  deps: React.DependencyList,
  delay: number = 500
): void {
  const depsString = useMemo(() => JSON.stringify(deps), [deps]);
  const debouncedDeps = useDebounce(depsString, delay);

  useEffect(() => {
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedDeps]);
}
