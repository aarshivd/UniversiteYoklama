import { useEffect, useRef, useCallback } from 'react';

/**
 * Return type for useInactivityTimeout hook
 */
export interface UseInactivityTimeoutReturn {
  /** Reset the inactivity timer */
  resetTimer: () => void;
  /** Get remaining time in seconds before timeout */
  getRemainingTime: () => number;
  /** Get last activity timestamp */
  getLastActivity: () => number;
}

/**
 * Options for useInactivityTimeout hook
 */
export interface UseInactivityTimeoutOptions {
  /** Callback function to execute when user becomes inactive */
  onInactive: () => void;
  /** Inactivity timeout in minutes (default: 15) */
  timeoutMinutes?: number;
  /** Whether the inactivity detection is enabled (default: true) */
  enabled?: boolean;
}

/**
 * Custom hook for detecting user inactivity
 * Tracks user activity (mouse, keyboard, touch, scroll) and triggers callback after timeout
 * 
 * @param onInactive - Callback function to execute when user becomes inactive
 * @param timeoutMinutes - Inactivity timeout in minutes (default: 15)
 * @param enabled - Whether the inactivity detection is enabled (default: true)
 */
export const useInactivityTimeout = (
  onInactive: () => void,
  timeoutMinutes: number = 15,
  enabled: boolean = true
): UseInactivityTimeoutReturn => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  /**
   * Reset the inactivity timer
   */
  const resetTimer = useCallback(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Update last activity time
    lastActivityRef.current = Date.now();

    // Only set new timeout if enabled
    if (!enabled) {
      return;
    }

    // Set new timeout
    const timeoutMs = timeoutMinutes * 60 * 1000;
    timeoutRef.current = setTimeout(() => {
      console.log('User inactive for', timeoutMinutes, 'minutes - triggering logout');
      onInactive();
    }, timeoutMs);
  }, [onInactive, timeoutMinutes, enabled]);

  /**
   * Get remaining time in seconds
   */
  const getRemainingTime = useCallback((): number => {
    const elapsedMs = Date.now() - lastActivityRef.current;
    const timeoutMs = timeoutMinutes * 60 * 1000;
    const remainingMs = Math.max(0, timeoutMs - elapsedMs);
    return Math.floor(remainingMs / 1000);
  }, [timeoutMinutes]);

  /**
   * Get last activity timestamp
   */
  const getLastActivity = useCallback((): number => {
    return lastActivityRef.current;
  }, []);

  useEffect(() => {
    if (!enabled) {
      // Clear timeout if disabled
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    // Events to track user activity
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'wheel',
    ];

    // Activity handler with throttling
    let throttleTimer: ReturnType<typeof setTimeout> | null = null;
    const handleActivity = () => {
      // Throttle events to avoid excessive timer resets
      if (throttleTimer) {
        return;
      }

      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, 1000); // Throttle to once per second

      resetTimer();
    };

    // Add event listeners
    events.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Initialize timer
    resetTimer();

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (throttleTimer) {
        clearTimeout(throttleTimer);
      }
      events.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [resetTimer, enabled]);

  return {
    resetTimer,
    getRemainingTime,
    getLastActivity,
  };
};

export default useInactivityTimeout;