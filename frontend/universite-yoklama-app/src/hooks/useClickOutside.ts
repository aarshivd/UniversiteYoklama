import { useEffect, useRef, type RefObject } from 'react';
import { useEscapeKey } from './useKeyboardShortcut';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Return type for useClickOutsideMultiple hook
 */
export type UseClickOutsideMultipleReturn = (element: HTMLElement | null) => void;

// ============================================================================
// USE CLICK OUTSIDE HOOK
// ============================================================================

/**
 * Detect clicks outside of a referenced element
 * Useful for closing dropdowns, modals, popovers, etc.
 *
 * @param handler - Callback function to execute on outside click
 * @param enabled - Whether the hook is enabled (default: true)
 * @returns RefObject to attach to the element
 * @example
 * ```tsx
 * const MyDropdown = () => {
 *   const [isOpen, setIsOpen] = useState(false);
 *   const ref = useClickOutside<HTMLDivElement>(() => setIsOpen(false), isOpen);
 *
 *   return (
 *     <div ref={ref}>
 *       <button onClick={() => setIsOpen(true)}>Open</button>
 *       {isOpen && <div>Dropdown content</div>}
 *     </div>
 *   );
 * };
 * ```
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
 * Useful when you have multiple elements that should be considered "inside"
 *
 * @param handler - Callback function to execute on outside click
 * @param enabled - Whether the hook is enabled (default: true)
 * @returns Function to create refs
 * @example
 * ```tsx
 * const MyComponent = () => {
 *   const [isOpen, setIsOpen] = useState(false);
 *   const createRef = useClickOutsideMultiple(() => setIsOpen(false), isOpen);
 *
 *   return (
 *     <>
 *       <button ref={createRef}>Trigger</button>
 *       {isOpen && <div ref={createRef}>Menu</div>}
 *     </>
 *   );
 * };
 * ```
 */
export function useClickOutsideMultiple(
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled: boolean = true
): UseClickOutsideMultipleReturn {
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
// USE CLICK OUTSIDE OR ESCAPE
// ============================================================================

/**
 * Detect clicks outside of a referenced element OR Escape key press
 * Combines useClickOutside and useEscapeKey for common modal/dropdown patterns
 *
 * @param handler - Callback function to execute
 * @param enabled - Whether the hook is enabled (default: true)
 * @returns RefObject to attach to the element
 * @example
 * ```tsx
 * const Modal = ({ onClose }: { onClose: () => void }) => {
 *   const ref = useClickOutsideOrEscape<HTMLDivElement>(onClose);
 *
 *   return (
 *     <div className="overlay">
 *       <div ref={ref} className="modal">
 *         Modal content - click outside or press Escape to close
 *       </div>
 *     </div>
 *   );
 * };
 * ```
 */
export function useClickOutsideOrEscape<T extends HTMLElement = HTMLElement>(
  handler: (event: MouseEvent | TouchEvent | KeyboardEvent) => void,
  enabled: boolean = true
): RefObject<T | null> {
  const ref = useClickOutside<T>(handler, enabled);
  useEscapeKey(handler, { enabled });
  return ref;
}
