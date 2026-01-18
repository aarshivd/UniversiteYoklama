import { useEffect, useCallback, useRef, useState } from 'react';

// ============================================================================
// USE SCROLL LOCK HOOK
// ============================================================================
/**
 * Lock body scroll - useful for modals, drawers, etc.
 * @param locked - Whether scroll should be locked
 */
export function useScrollLock(locked: boolean = false): void {
  useEffect(() => {
    if (!locked) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    // Get scrollbar width
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    // Lock scroll
    document.body.style.overflow = 'hidden';

    // Add padding to prevent layout shift
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      // Restore original styles
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [locked]);
}

// ============================================================================
// USE SCROLL LOCK WITH TOGGLE
// ============================================================================
/**
 * Lock body scroll with toggle function
 * @returns [isLocked, lock, unlock, toggle]
 */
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

// ============================================================================
// USE PREVENT SCROLL
// ============================================================================
/**
 * Prevent scroll on a specific element
 * @param enabled - Whether scroll prevention is enabled
 * @returns Ref to attach to the element
 */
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

// ============================================================================
// USE LOCK BODY SCROLL ON MOUNT
// ============================================================================
/**
 * Lock body scroll on component mount
 * Automatically unlocks on unmount
 */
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

// ============================================================================
// USE SCROLL POSITION
// ============================================================================
/**
 * Get current scroll position
 * @returns { x: number; y: number }
 */
export function useScrollPosition(): { x: number; y: number } {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleScroll = () => {
      setPosition({
        x: window.scrollX,
        y: window.scrollY,
      });
    };

    // Set initial position
    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return position;
}

// ============================================================================
// USE SCROLL TO TOP
// ============================================================================
/**
 * Scroll to top utility
 * @returns scrollToTop function
 */
export function useScrollToTop(): (behavior?: ScrollBehavior) => void {
  return useCallback((behavior: ScrollBehavior = 'smooth') => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior,
    });
  }, []);
}

// ============================================================================
// USE SCROLL INTO VIEW
// ============================================================================
/**
 * Scroll element into view
 * @returns Tuple of [ref, scrollIntoView function]
 * @example
 * ```tsx
 * const [ref, scrollIntoView] = useScrollIntoView<HTMLDivElement>();
 *
 * return (
 *   <>
 *     <button onClick={() => scrollIntoView()}>Scroll to element</button>
 *     <div ref={ref}>Target element</div>
 *   </>
 * );
 * ```
 */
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
