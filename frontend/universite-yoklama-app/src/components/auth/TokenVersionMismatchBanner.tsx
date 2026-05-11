import { useEffect, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function TokenVersionMismatchBanner() {
  const { tokenVersionMismatch } = useAuth();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!tokenVersionMismatch) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className="fixed top-0 inset-x-0 z-[9999] flex items-center gap-3 px-4 py-3 bg-mtu-orange-500 text-white shadow-lg"
    >
      <ShieldAlert className="w-5 h-5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">Oturum İptal Edildi</p>
        <p className="text-xs opacity-90">Güvenlik nedeniyle oturumunuz iptal edildi. Yeniden giriş yapılıyor...</p>
      </div>
    </div>
  );
}
