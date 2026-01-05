import { useEffect, useCallback, useRef, useState } from 'react';

export interface UseAutoSaveOptions<T> {
  data: T;
  onSave: (data: T) => Promise<void>;
  interval?: number; // ms
  debounce?: number; // ms
  enabled?: boolean;
  storageKey?: string; // For localStorage backup
}

export interface UseAutoSaveReturn {
  isSaving: boolean;
  lastSaved: Date | null;
  error: string | null;
  forceSave: () => Promise<void>;
  clearDraft: () => void;
}

export function useAutoSave<T>({
  data,
  onSave,
  interval = 30000, // 30 seconds
  debounce = 2000, // 2 seconds
  enabled = true,
  storageKey,
}: UseAutoSaveOptions<T>): UseAutoSaveReturn {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dataRef = useRef(data);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const lastDataRef = useRef('');

  // Update data ref
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Save to localStorage as backup
  useEffect(() => {
    if (storageKey && enabled) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch (e) {
        console.warn('Failed to save draft to localStorage:', e);
      }
    }
  }, [data, storageKey, enabled]);

  const save = useCallback(async () => {
    const currentData = JSON.stringify(dataRef.current);

    // Skip if data hasn't changed
    if (currentData === lastDataRef.current) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onSave(dataRef.current);
      lastDataRef.current = currentData;
      setLastSaved(new Date());

      // Clear localStorage backup after successful save
      if (storageKey) {
        localStorage.removeItem(storageKey);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kaydetme hatası');
    } finally {
      setIsSaving(false);
    }
  }, [onSave, storageKey]);

  // Debounced save on data change
  useEffect(() => {
    if (!enabled) return;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      save();
    }, debounce);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [data, debounce, enabled, save]);

  // Interval save
  useEffect(() => {
    if (!enabled || !interval) return;

    intervalRef.current = setInterval(() => {
      save();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [interval, enabled, save]);

  // Save on unmount
  useEffect(() => {
    return () => {
      if (enabled && dataRef.current) {
        // Synchronous save attempt on unmount
        const currentData = JSON.stringify(dataRef.current);
        if (currentData !== lastDataRef.current && storageKey) {
          try {
            localStorage.setItem(storageKey, currentData);
          } catch (e) {
            console.warn('Failed to save on unmount:', e);
          }
        }
      }
    };
  }, [enabled, storageKey]);

  const forceSave = useCallback(async () => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    await save();
  }, [save]);

  const clearDraft = useCallback(() => {
    if (storageKey) {
      localStorage.removeItem(storageKey);
    }
    lastDataRef.current = '';
  }, [storageKey]);

  return {
    isSaving,
    lastSaved,
    error,
    forceSave,
    clearDraft,
  };
}

// Helper hook to restore draft from localStorage
export function useDraftRestore<T>(storageKey: string): T | null {
  const [draft, setDraft] = useState<T | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setDraft(JSON.parse(saved) as T);
      }
    } catch (e) {
      console.warn('Failed to restore draft:', e);
    }
  }, [storageKey]);

  return draft;
}
