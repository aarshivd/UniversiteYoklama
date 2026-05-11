
import { useEffect, useRef, useCallback } from 'react';

interface UseFocusTrapOptions {

  enabled?: boolean;

  initialFocus?: 'first' | 'last' | 'none';

  returnFocus?: boolean;

  onEscape?: () => void;
}

const FOCUSABLE_SELECTORS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(', ');

export function useFocusTrap<T extends HTMLElement>(options: UseFocusTrapOptions = {}) {
  const {
    enabled = true,
    initialFocus = 'first',
    returnFocus = true,
    onEscape,
  } = options;

  const containerRef = useRef<T>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const hasSetInitialFocus = useRef(false);

  const getFocusableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];

    const elements = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS)
    );

    return elements.filter((el) => {
      const style = window.getComputedStyle(el);
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        !el.hasAttribute('hidden') &&
        el.offsetParent !== null
      );
    });
  }, []);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      if (event.key === 'Escape' && onEscape) {
        event.preventDefault();
        onEscape();
        return;
      }

      if (event.key !== 'Tab') return;

      const activeEl = document.activeElement as HTMLElement;
      if (activeEl) {
        const closestDialog = activeEl.closest('[role="dialog"][aria-modal="true"]');
        if (closestDialog && !containerRef.current?.contains(closestDialog)) {
          return;
        }
      }

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (!firstElement || !lastElement) return;

      const activeElement = document.activeElement as HTMLElement;

      if (event.shiftKey) {
        if (activeElement === firstElement || !containerRef.current?.contains(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
      }
      else {
        if (activeElement === lastElement || !containerRef.current?.contains(activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    },
    [enabled, onEscape, getFocusableElements]
  );

  useEffect(() => {
    if (!enabled) {
      hasSetInitialFocus.current = false;
      return;
    }

    if (hasSetInitialFocus.current) return;

    previousActiveElement.current = document.activeElement as HTMLElement;

    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0 && initialFocus !== 'none') {
      requestAnimationFrame(() => {
        const targetElement =
          initialFocus === 'last'
            ? focusableElements[focusableElements.length - 1]
            : focusableElements[0];
        targetElement?.focus();
        hasSetInitialFocus.current = true;
      });
    } else {
      hasSetInitialFocus.current = true;
    }
  }, [enabled, initialFocus, getFocusableElements]);

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);

      if (returnFocus && previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    };
  }, [enabled, handleKeyDown, returnFocus]);

  return containerRef;
}

export default useFocusTrap;

