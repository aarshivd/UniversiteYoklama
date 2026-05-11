import { useEffect, useRef, type RefObject } from 'react';
import { useEscapeKey } from './useKeyboardShortcut';



export type UseClickOutsideMultipleReturn = (element: HTMLElement | null) => void;



export function useClickOutside<T extends HTMLElement = HTMLElement>(
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled: boolean = true
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;

      if (!ref.current || ref.current.contains(target)) {
        return;
      }

      handlerRef.current(event);
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);

    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [enabled]);

  return ref;
}



export function useClickOutsideMultiple(
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled: boolean = true
): UseClickOutsideMultipleReturn {
  const refs = useRef<Set<HTMLElement>>(new Set());
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;

      const isInside = Array.from(refs.current).some((element) =>
        element.contains(target)
      );

      if (!isInside) {
        handlerRef.current(event);
      }
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);

    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [enabled]);

  const createRef = (element: HTMLElement | null) => {
    if (element) {
      refs.current.add(element);
    } else {
      refs.current.forEach((ref) => {
        if (!document.contains(ref)) {
          refs.current.delete(ref);
        }
      });
    }
  };

  return createRef;
}



export function useClickOutsideOrEscape<T extends HTMLElement = HTMLElement>(
  handler: (event: MouseEvent | TouchEvent | KeyboardEvent) => void,
  enabled: boolean = true
): RefObject<T | null> {
  const ref = useClickOutside<T>(handler, enabled);
  useEscapeKey(handler, { enabled });
  return ref;
}

