import { useEffect, useRef } from 'react';

export interface KeyboardShortcutOptions {
  enabled?: boolean;
  preventDefault?: boolean;
  enableOnFormTags?: boolean;
  repeatOnHold?: boolean;
}

export type KeyCombo = string | string[];

function isFormTag(element: HTMLElement): boolean {
  const tagName = element.tagName.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    element.isContentEditable
  );
}

function parseKeyCombo(combo: string): {
  key: string;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
} {
  const parts = combo.toLowerCase().split('+').map((p) => p.trim());
  const key = parts[parts.length - 1] ?? '';

  return {
    key,
    ctrl: parts.includes('ctrl') || parts.includes('control'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
    meta: parts.includes('meta') || parts.includes('cmd') || parts.includes('command'),
  };
}

function matchesKeyCombo(event: KeyboardEvent, combo: string): boolean {
  const parsed = parseKeyCombo(combo);
  const eventKey = event.key.toLowerCase();

  return (
    eventKey === parsed.key &&
    event.ctrlKey === parsed.ctrl &&
    event.shiftKey === parsed.shift &&
    event.altKey === parsed.alt &&
    event.metaKey === parsed.meta
  );
}


export function useKeyboardShortcut(
  keys: KeyCombo,
  callback: (event: KeyboardEvent) => void,
  options: KeyboardShortcutOptions = {}
): void {
  const {
    enabled = true,
    preventDefault = true,
    enableOnFormTags = false,
    repeatOnHold = false,
  } = options;

  const callbackRef = useRef(callback);
  const keysPressed = useRef(new Set<string>());

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;

      if (!enableOnFormTags && isFormTag(target)) {
        return;
      }

      const keyArray = Array.isArray(keys) ? keys : [keys];

      const matches = keyArray.some((combo) => matchesKeyCombo(event, combo));

      if (matches) {
        if (!repeatOnHold && keysPressed.current.has(event.key)) {
          return;
        }

        keysPressed.current.add(event.key);

        if (preventDefault) {
          event.preventDefault();
          event.stopPropagation();
        }

        callbackRef.current(event);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      keysPressed.current.delete(event.key);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      keysPressed.current.clear();
    };
  }, [keys, enabled, preventDefault, enableOnFormTags, repeatOnHold]);
}



export function useEscapeKey(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut('escape', callback, {
    ...options,
    preventDefault: true,
  });
}


export function useEnterKey(
  callback: (event: KeyboardEvent) => void,
  options?: KeyboardShortcutOptions
): void {
  useKeyboardShortcut('enter', callback, options);
}


export function useSearchShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+k', 'meta+k'], callback, {
    ...options,
    preventDefault: true,
  });
}


export function useSaveShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+s', 'meta+s'], callback, {
    ...options,
    preventDefault: true,
  });
}


export function useCopyShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: KeyboardShortcutOptions
): void {
  useKeyboardShortcut(['ctrl+c', 'meta+c'], callback, options);
}


export function usePasteShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: KeyboardShortcutOptions
): void {
  useKeyboardShortcut(['ctrl+v', 'meta+v'], callback, options);
}


export function useUndoShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+z', 'meta+z'], callback, {
    ...options,
    preventDefault: true,
  });
}


export function useRedoShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+shift+z', 'meta+shift+z'], callback, {
    ...options,
    preventDefault: true,
  });
}


export function useArrowKeys(
  callbacks: {
    up?: (event: KeyboardEvent) => void;
    down?: (event: KeyboardEvent) => void;
    left?: (event: KeyboardEvent) => void;
    right?: (event: KeyboardEvent) => void;
  },
  options?: KeyboardShortcutOptions
): void {
  const { up, down, left, right } = callbacks;

  useKeyboardShortcut('arrowup', up || (() => {}), { ...options, enabled: !!up });
  useKeyboardShortcut('arrowdown', down || (() => {}), { ...options, enabled: !!down });
  useKeyboardShortcut('arrowleft', left || (() => {}), { ...options, enabled: !!left });
  useKeyboardShortcut('arrowright', right || (() => {}), { ...options, enabled: !!right });
}


export function useHotkeys(
  hotkeys: Record<string, (event: KeyboardEvent) => void>,
  options?: KeyboardShortcutOptions
): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;

      if (!options?.enableOnFormTags && isFormTag(target)) {
        return;
      }

      Object.entries(hotkeys).forEach(([combo, callback]) => {
        if (matchesKeyCombo(event, combo)) {
          if (options?.preventDefault !== false) {
            event.preventDefault();
            event.stopPropagation();
          }
          callback(event);
        }
      });
    };

    if (options?.enabled !== false) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [hotkeys, options]);
}

