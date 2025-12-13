import { useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';

interface UseApiOptions {
  showSuccessToast?: boolean;
  successMessage?: string;
  showErrorToast?: boolean;
  autoExecute?: boolean;
}

export function useApi<T>(
  apiFunc: (...args: any[]) => Promise<T>,
  options: UseApiOptions = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const execute = useCallback(
    async (...args: any[]) => {
      try {
        setLoading(true);
        setError(null);
        const result = await apiFunc(...args);
        setData(result);
        
        if (options.showSuccessToast && options.successMessage) {
          toast.success(options.successMessage);
        }
        
        return result;
      } catch (err: any) {
        setError(err);
        
        if (options.showErrorToast !== false) {
          const errorMessage = err?.response?.data?.error || 
                             err?.response?.data?.message || 
                             err?.message || 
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
      execute();
    }
  }, []);

  return { data, loading, error, execute };
}