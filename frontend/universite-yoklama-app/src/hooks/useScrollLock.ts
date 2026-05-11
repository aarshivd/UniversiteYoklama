import { useEffect, useCallback, useRef, useState } from 'react';


export function useScrollLock(locked: boolean = false): void {
  useEffect(() => {
    if (!locked) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [locked]);
}


export function useScrollLockToggle(): [
  boolean,
  () => void,
  () => void,
  () => void
] {
  const [isLocked, setIsLocked] = useState(false);

  useScrollLock(isLocked);

  const lock = useCallback(() => {
    setIsLocked(true);
  }, []);

  const unlock = useCallback(() => {
    setIsLocked(false);
  }, []);

  const toggle = useCallback(() => {
    setIsLocked((prev) => !prev);
  }, []);

  return [isLocked, lock, unlock, toggle];
}


export function usePreventScroll<T extends HTMLElement = HTMLElement>(
  enabled: boolean = true
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (!enabled || !ref.current) return;

    const element = ref.current;

    const preventScroll = (e: WheelEvent | TouchEvent) => {
      e.preventDefault();
    };

    element.addEventListener('wheel', preventScroll, { passive: false });
    element.addEventListener('touchmove', preventScroll, { passive: false });

    return () => {
      element.removeEventListener('wheel', preventScroll);
      element.removeEventListener('touchmove', preventScroll);
    };
  }, [enabled]);

  return ref;
}


export function useLockBodyScrollOnMount(): void {
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, []);
}


export function useScrollPosition(): { x: number; y: number } {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleScroll = () => {
      setPosition({
        x: window.scrollX,
        y: window.scrollY,
      });
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return position;
}


export function useScrollToTop(): (behavior?: ScrollBehavior) => void {
  return useCallback((behavior: ScrollBehavior = 'smooth') => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior,
    });
  }, []);
}


export function useScrollIntoView<T extends HTMLElement = HTMLElement>(): [
  React.RefObject<T | null>,
  (options?: ScrollIntoViewOptions) => void
] {
  const ref = useRef<T | null>(null);

  const scrollIntoView = useCallback((options?: ScrollIntoViewOptions) => {
    if (ref.current) {
      ref.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        ...options,
      });
    }
  }, []);

  return [ref, scrollIntoView];
}

