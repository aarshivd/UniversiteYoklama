import { useState, useCallback, useEffect } from 'react';
import { toast } from '@/components/molecules/Toast';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Options for useApi hook
 */
export interface UseApiOptions {
  /** Show success toast notification */
  showSuccessToast?: boolean;
  /** Success message for toast */
  successMessage?: string;
  /** Show error toast notification (default: true) */
  showErrorToast?: boolean;
  /** Auto-execute on mount */
  autoExecute?: boolean;
}

/**
 * Return type for useApi hook
 */
export interface UseApiReturn<T, TArgs extends unknown[]> {
  /** Response data */
  data: T | null;
  /** Loading state */
  loading: boolean;
  /** Error object if request failed */
  error: Error | null;
  /** Execute the API call */
  execute: (...args: TArgs) => Promise<T | null>;
}

// ============================================================================
// USE API HOOK
// ============================================================================

/**
 * Generic hook for API calls with loading state, error handling, and toast notifications
 *
 * Features:
 * - Automatic loading state management
 * - Error handling with toast notifications
 * - Success toast notifications (optional)
 * - Auto-execute on mount (optional)
 *
 * @param apiFunc - API function to call
 * @param options - Configuration options
 * @returns API state and execute function
 * @example
 * ```tsx
 * // Basic usage
 * const { data, loading, error, execute } = useApi(
 *   () => coursesApi.getAll()
 * );
 *
 * // With success toast
 * const { execute: createCourse } = useApi(
 *   (data: CreateCourseDto) => coursesApi.create(data),
 *   { showSuccessToast: true, successMessage: 'Ders oluşturuldu!' }
 * );
 *
 * // Auto-execute on mount
 * const { data: courses, loading } = useApi(
 *   () => coursesApi.getAll(),
 *   { autoExecute: true }
 * );
 *
 * // Disable error toast
 * const { execute: silentFetch } = useApi(
 *   () => api.fetch(),
 *   { showErrorToast: false }
 * );
 * ```
 */
export function useApi<T, TArgs extends unknown[] = unknown[]>(
  apiFunc: (...args: TArgs) => Promise<T>,
  options: UseApiOptions = {}
): UseApiReturn<T, TArgs> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const execute = useCallback(
    async (...args: TArgs) => {
      try {
        setLoading(true);
        setError(null);
        const result = await apiFunc(...args);
        setData(result);

        if (options.showSuccessToast && options.successMessage) {
          toast.success(options.successMessage);
        }

        return result;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error('Bilinmeyen hata');
        setError(error);

        if (options.showErrorToast !== false) {
          const axiosError = err as {
            response?: { data?: { error?: string; message?: string } };
            message?: string;
          };
          const errorMessage =
            axiosError?.response?.data?.error ||
            axiosError?.response?.data?.message ||
            axiosError?.message ||
            'Bir hata oluştu';
          toast.error(errorMessage);
        }

        return null;
      } finally {
        setLoading(false);
      }
    },
    [apiFunc, options.showSuccessToast, options.successMessage, options.showErrorToast]
  );

  useEffect(() => {
    if (options.autoExecute) {
      (execute as () => Promise<T | null>)();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, loading, error, execute };
}
