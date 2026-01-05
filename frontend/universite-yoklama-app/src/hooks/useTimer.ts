import { useState, useEffect, useRef } from 'react';

interface UseTimerReturn {
  timeLeft: number;
  isActive: boolean;
  start: (duration: number) => void;
  stop: () => void;
  reset: () => void;
}

export const useTimer = (): UseTimerReturn => {
  const [timeLeft, setTimeLeft] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const start = (duration: number) => {
    setTimeLeft(duration);
    setIsActive(true);
  };

  const stop = () => {
    setIsActive(false);
  };

  const reset = () => {
    setTimeLeft(0);
    setIsActive(false);
  };

  return { timeLeft, isActive, start, stop, reset };
};