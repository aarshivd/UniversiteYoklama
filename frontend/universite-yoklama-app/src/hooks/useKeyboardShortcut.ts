import { useEffect, useRef } from 'react';

// ============================================================================
// TYPES
// ============================================================================
export interface KeyboardShortcutOptions {
  enabled?: boolean;
  preventDefault?: boolean;
  enableOnFormTags?: boolean;
  repeatOnHold?: boolean;
}

export type KeyCombo = string | string[];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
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

// ============================================================================
// USE KEYBOARD SHORTCUT HOOK
// ============================================================================
/**
 * Register keyboard shortcuts
 * @param keys - Key combination (e.g., "ctrl+k", "shift+enter")
 * @param callback - Function to execute when shortcut is triggered
 * @param options - Configuration options
 */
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

  // Update callback ref when it changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;

      // Check if we should ignore form tags
      if (!enableOnFormTags && isFormTag(target)) {
        return;
      }

      // Convert keys to array if it's a string
      const keyArray = Array.isArray(keys) ? keys : [keys];

      // Check if any key combo matches
      const matches = keyArray.some((combo) => matchesKeyCombo(event, combo));

      if (matches) {
        // Prevent repeated calls if key is held down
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

// ============================================================================
// PRESET SHORTCUTS
// ============================================================================

/**
 * Listen for Escape key press
 */
export function useEscapeKey(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut('escape', callback, {
    ...options,
    preventDefault: true,
  });
}

/**
 * Listen for Enter key press
 */
export function useEnterKey(
  callback: (event: KeyboardEvent) => void,
  options?: KeyboardShortcutOptions
): void {
  useKeyboardShortcut('enter', callback, options);
}

/**
 * Listen for common search shortcut (Ctrl+K or Cmd+K)
 */
export function useSearchShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+k', 'meta+k'], callback, {
    ...options,
    preventDefault: true,
  });
}

/**
 * Listen for Save shortcut (Ctrl+S or Cmd+S)
 */
export function useSaveShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+s', 'meta+s'], callback, {
    ...options,
    preventDefault: true,
  });
}

/**
 * Listen for Copy shortcut (Ctrl+C or Cmd+C)
 */
export function useCopyShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: KeyboardShortcutOptions
): void {
  useKeyboardShortcut(['ctrl+c', 'meta+c'], callback, options);
}

/**
 * Listen for Paste shortcut (Ctrl+V or Cmd+V)
 */
export function usePasteShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: KeyboardShortcutOptions
): void {
  useKeyboardShortcut(['ctrl+v', 'meta+v'], callback, options);
}

/**
 * Listen for Undo shortcut (Ctrl+Z or Cmd+Z)
 */
export function useUndoShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+z', 'meta+z'], callback, {
    ...options,
    preventDefault: true,
  });
}

/**
 * Listen for Redo shortcut (Ctrl+Shift+Z or Cmd+Shift+Z)
 */
export function useRedoShortcut(
  callback: (event: KeyboardEvent) => void,
  options?: Omit<KeyboardShortcutOptions, 'preventDefault'>
): void {
  useKeyboardShortcut(['ctrl+shift+z', 'meta+shift+z'], callback, {
    ...options,
    preventDefault: true,
  });
}

/**
 * Listen for arrow keys
 */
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

// ============================================================================
// USE HOT KEYS
// ============================================================================
/**
 * Register multiple keyboard shortcuts at once
 */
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
