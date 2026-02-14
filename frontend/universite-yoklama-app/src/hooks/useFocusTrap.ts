// ═══════════════════════════════════════════════════════════════════════════════
// USE FOCUS TRAP HOOK
// Accessibility: Keeps keyboard focus within a container (modals, drawers)
// ═══════════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useCallback } from 'react';

interface UseFocusTrapOptions {
  /** Whether the focus trap is active */
  enabled?: boolean;
  /** Where to focus initially: 'first', 'last', or 'none' */
  initialFocus?: 'first' | 'last' | 'none';
  /** Whether to return focus to the previously focused element on unmount */
  returnFocus?: boolean;
  /** Callback when Escape key is pressed */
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

  // Get all focusable elements within the container
  const getFocusableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];

    const elements = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS)
    );

    // Filter out hidden elements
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

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Handle Escape key
      if (event.key === 'Escape' && onEscape) {
        event.preventDefault();
        onEscape();
        return;
      }

      // Handle Tab key for focus trapping
      if (event.key !== 'Tab') return;

      // Don't trap Tab if focus is in a portal-rendered nested dialog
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

      // Guard against undefined elements
      if (!firstElement || !lastElement) return;

      const activeElement = document.activeElement as HTMLElement;

      // Shift + Tab: Move backwards
      if (event.shiftKey) {
        if (activeElement === firstElement || !containerRef.current?.contains(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
      }
      // Tab: Move forwards
      else {
        if (activeElement === lastElement || !containerRef.current?.contains(activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    },
    [enabled, onEscape, getFocusableElements]
  );

  // Effect 1: Initial focus - only runs once when modal opens
  // Separated to prevent focus reset on every keystroke
  useEffect(() => {
    if (!enabled) {
      hasSetInitialFocus.current = false;
      return;
    }

    // Only set initial focus once per modal open
    if (hasSetInitialFocus.current) return;

    // Store the previously focused element
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Set initial focus
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0 && initialFocus !== 'none') {
      // Use requestAnimationFrame to ensure DOM is ready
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

  // Effect 2: Keydown listener - can safely re-run without affecting focus
  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);

      // Return focus to the previously focused element when modal closes
      if (returnFocus && previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    };
  }, [enabled, handleKeyDown, returnFocus]);

  return containerRef;
}

export default useFocusTrap;
