import { useEffect, useRef, type RefObject } from 'react';

// ============================================================================
// USE CLICK OUTSIDE HOOK
// ============================================================================
/**
 * Detect clicks outside of a referenced element
 * @param handler - Callback function to execute on outside click
 * @param enabled - Whether the hook is enabled (default: true)
 * @returns RefObject to attach to the element
 */
export function useClickOutside<T extends HTMLElement = HTMLElement>(
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled: boolean = true
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const handlerRef = useRef(handler);

  // Update handler ref when it changes
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;

      // Do nothing if clicking ref's element or descendent elements
      if (!ref.current || ref.current.contains(target)) {
        return;
      }

      handlerRef.current(event);
    };

    // Add event listeners
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);

    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [enabled]);

  return ref;
}

// ============================================================================
// USE CLICK OUTSIDE WITH MULTIPLE REFS
// ============================================================================
/**
 * Detect clicks outside of multiple referenced elements
 * @param handler - Callback function to execute on outside click
 * @param enabled - Whether the hook is enabled (default: true)
 * @returns Function to create refs
 */
export function useClickOutsideMultiple(
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled: boolean = true
) {
  const refs = useRef<Set<HTMLElement>>(new Set());
  const handlerRef = useRef(handler);

  // Update handler ref when it changes
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;

      // Check if click is inside any of the refs
      const isInside = Array.from(refs.current).some((element) =>
        element.contains(target)
      );

      if (!isInside) {
        handlerRef.current(event);
      }
    };

    // Add event listeners
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);

    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [enabled]);

  // Function to create refs
  const createRef = (element: HTMLElement | null) => {
    if (element) {
      refs.current.add(element);
    } else {
      // Remove stale refs
      refs.current.forEach((ref) => {
        if (!document.contains(ref)) {
          refs.current.delete(ref);
        }
      });
    }
  };

  return createRef;
}

// ============================================================================
// USE ESCAPE KEY
// ============================================================================
/**
 * Listen for Escape key press
 * @param handler - Callback function to execute on Escape key press
 * @param enabled - Whether the hook is enabled (default: true)
 */
export function useEscapeKey(
  handler: (event: KeyboardEvent) => void,
  enabled: boolean = true
): void {
  const handlerRef = useRef(handler);

  // Update handler ref when it changes
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handlerRef.current(event);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}

// ============================================================================
// USE CLICK OUTSIDE OR ESCAPE
// ============================================================================
/**
 * Detect clicks outside of a referenced element OR Escape key press
 * @param handler - Callback function to execute
 * @param enabled - Whether the hook is enabled (default: true)
 * @returns RefObject to attach to the element
 */
export function useClickOutsideOrEscape<T extends HTMLElement = HTMLElement>(
  handler: (event: MouseEvent | TouchEvent | KeyboardEvent) => void,
  enabled: boolean = true
): RefObject<T | null> {
  const ref = useClickOutside<T>(handler, enabled);
  useEscapeKey(handler, enabled);
  return ref;
}
