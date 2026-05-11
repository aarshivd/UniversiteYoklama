import { useState, useCallback, useEffect } from 'react';
import { toast } from '@/components/molecules/Toast';



export interface UseApiOptions {

  showSuccessToast?: boolean;

  successMessage?: string;

  showErrorToast?: boolean;

  autoExecute?: boolean;
}


export interface UseApiReturn<T, TArgs extends unknown[]> {

  data: T | null;

  loading: boolean;

  error: Error | null;

  execute: (...args: TArgs) => Promise<T | null>;
}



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
  }, []);

  return { data, loading, error, execute };
}

