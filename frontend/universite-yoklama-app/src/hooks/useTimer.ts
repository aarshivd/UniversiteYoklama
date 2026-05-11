import { useState, useEffect, useRef, useCallback } from 'react';


export interface UseTimerReturn {

  timeLeft: number;

  isActive: boolean;

  start: (duration: number) => void;

  stop: () => void;

  reset: () => void;

  restart: () => void;

  getFormattedTime: () => string;
}


export const useTimer = (): UseTimerReturn => {
  const [timeLeft, setTimeLeft] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef<number>(0);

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

  
  const start = useCallback((duration: number) => {
    durationRef.current = duration;
    setTimeLeft(duration);
    setIsActive(true);
  }, []);

  
  const stop = useCallback(() => {
    setIsActive(false);
  }, []);

  
  const reset = useCallback(() => {
    setTimeLeft(0);
    setIsActive(false);
    durationRef.current = 0;
  }, []);

  
  const restart = useCallback(() => {
    if (durationRef.current > 0) {
      setTimeLeft(durationRef.current);
      setIsActive(true);
    }
  }, []);

  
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

