import { useEffect, useRef, useCallback } from 'react';


export interface UseInactivityTimeoutReturn {

  resetTimer: () => void;

  getRemainingTime: () => number;

  getLastActivity: () => number;
}


export interface UseInactivityTimeoutOptions {

  onInactive: () => void;

  timeoutMinutes?: number;

  enabled?: boolean;
}


export const useInactivityTimeout = (
  onInactive: () => void,
  timeoutMinutes: number = 15,
  enabled: boolean = true
): UseInactivityTimeoutReturn => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  
  const resetTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    lastActivityRef.current = Date.now();

    if (!enabled) {
      return;
    }

    const timeoutMs = timeoutMinutes * 60 * 1000;
    timeoutRef.current = setTimeout(() => {
      console.log('User inactive for', timeoutMinutes, 'minutes - triggering logout');
      onInactive();
    }, timeoutMs);
  }, [onInactive, timeoutMinutes, enabled]);

  
  const getRemainingTime = useCallback((): number => {
    const elapsedMs = Date.now() - lastActivityRef.current;
    const timeoutMs = timeoutMinutes * 60 * 1000;
    const remainingMs = Math.max(0, timeoutMs - elapsedMs);
    return Math.floor(remainingMs / 1000);
  }, [timeoutMinutes]);

  
  const getLastActivity = useCallback((): number => {
    return lastActivityRef.current;
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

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

    let throttleTimer: ReturnType<typeof setTimeout> | null = null;
    const handleActivity = () => {
      if (throttleTimer) {
        return;
      }

      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, 1000);

      resetTimer();
    };

    events.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    resetTimer();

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

