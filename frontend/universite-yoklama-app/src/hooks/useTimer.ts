import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Timer hook return type
 */
export interface UseTimerReturn {
  /** Kalan sure (saniye) */
  timeLeft: number;
  /** Timer aktif mi */
  isActive: boolean;
  /** Timer'i baslat */
  start: (duration: number) => void;
  /** Timer'i durdur */
  stop: () => void;
  /** Timer'i sifirla */
  reset: () => void;
  /** Timer'i yeniden baslat (mevcut sureyle) */
  restart: () => void;
  /** Kalan sureyi formatli string olarak al (MM:SS veya HH:MM:SS) */
  getFormattedTime: () => string;
}

/**
 * Custom hook for countdown timer functionality
 * Provides start, stop, reset, restart controls with remaining time tracking
 *
 * @returns Timer controls and state
 * @example
 * ```tsx
 * const { timeLeft, isActive, start, stop, reset, restart, getFormattedTime } = useTimer();
 *
 * // Start 60 second timer
 * start(60);
 *
 * // Display formatted remaining time (MM:SS)
 * <span>{getFormattedTime()}</span>
 *
 * // Stop timer
 * stop();
 *
 * // Restart with same duration
 * restart();
 *
 * // Reset timer to 0
 * reset();
 * ```
 */
export const useTimer = (): UseTimerReturn => {
  const [timeLeft, setTimeLeft] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef<number>(0);

  // Cleanup interval on unmount or when timer state changes
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isActive, timeLeft]);

  /**
   * Start the timer with specified duration in seconds
   */
  const start = useCallback((duration: number) => {
    durationRef.current = duration;
    setTimeLeft(duration);
    setIsActive(true);
  }, []);

  /**
   * Stop/pause the timer
   */
  const stop = useCallback(() => {
    setIsActive(false);
  }, []);

  /**
   * Reset timer to 0 and stop
   */
  const reset = useCallback(() => {
    setTimeLeft(0);
    setIsActive(false);
    durationRef.current = 0;
  }, []);

  /**
   * Restart timer with the last used duration
   */
  const restart = useCallback(() => {
    if (durationRef.current > 0) {
      setTimeLeft(durationRef.current);
      setIsActive(true);
    }
  }, []);

  /**
   * Get formatted time string (MM:SS or HH:MM:SS)
   */
  const getFormattedTime = useCallback((): string => {
    const hours = Math.floor(timeLeft / 3600);
    const mins = Math.floor((timeLeft % 3600) / 60);
    const secs = timeLeft % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, [timeLeft]);

  return {
    timeLeft,
    isActive,
    start,
    stop,
    reset,
    restart,
    getFormattedTime,
  };
};
