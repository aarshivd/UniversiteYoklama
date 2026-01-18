// ═══════════════════════════════════════════════════════════════
// APP - ROOT APPLICATION COMPONENT
// MTÜ Yoklama Sistemi - Ana Uygulama Bileşeni
// ═══════════════════════════════════════════════════════════════

import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/contexts/SidebarContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { ToastProvider, ToastConnector, toast } from '@/components/molecules/Toast';
import { SessionExpiryWarningModal } from '@/components/auth/SessionExpiryWarningModal';
import { router } from '@/router';

// ═══════════════════════════════════════════════════════════════
// REACT QUERY DEVTOOLS (Sadece Development)
// ═══════════════════════════════════════════════════════════════

const ReactQueryDevtools = lazy(() =>
  import('@tanstack/react-query-devtools').then((d) => ({
    default: d.ReactQueryDevtools,
  }))
);

// ═══════════════════════════════════════════════════════════════
// QUERY CLIENT CONFIGURATION
// ═══════════════════════════════════════════════════════════════

/**
 * React Query Client - Global veri yönetimi yapılandırması
 *
 * Özellikler:
 * - 1 dakika stale time (veri tazeliği süresi)
 * - 5 dakika garbage collection time (önbellek temizleme)
 * - Pencere odaklanmasında yeniden fetch kapalı
 * - Ağ bağlantısı geldiğinde yeniden fetch açık
 * - Hata durumunda 1 kez yeniden deneme
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Veri tazeliği süresi - 1 dakika
      staleTime: 60 * 1000,

      // Önbellek temizleme süresi - 5 dakika
      gcTime: 5 * 60 * 1000,

      // Pencere odaklanmasında yeniden fetch yapma
      refetchOnWindowFocus: false,

      // Ağ bağlantısı geldiğinde yeniden fetch yap
      refetchOnReconnect: true,

      // Hata durumunda yeniden deneme sayısı
      retry: 1,

      // Yeniden deneme gecikmesi (exponential backoff)
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      // Mutation hata durumunda yeniden deneme yapma
      retry: false,

      // Global mutation hata yönetimi
      onError: (error: unknown) => {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (error as Error)?.message ||
          'Bir hata oluştu';

        // Toast ile hata bildirimi
        toast.error('İşlem Başarısız', message);

        // Development modunda konsola logla
        if (import.meta.env.DEV) {
          console.error('[Mutation Error]', error);
        }
      },
    },
  },
});

// ═══════════════════════════════════════════════════════════════
// APP COMPONENT
// ═══════════════════════════════════════════════════════════════

/**
 * App - Ana uygulama bileşeni
 *
 * Provider Hiyerarşisi (dıştan içe):
 * 1. QueryClientProvider - React Query veri yönetimi
 * 2. ThemeProvider - Tema (açık/koyu mod) yönetimi
 * 3. AuthProvider - Kimlik doğrulama durumu
 * 4. SidebarProvider - Sidebar açık/kapalı durumu
 * 5. NotificationProvider - Uygulama bildirimleri
 * 6. ToastProvider - Toast mesajları
 * 7. RouterProvider - Sayfa yönlendirme
 */
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          {/* Session Expiry Warning Modal - Global */}
          <SessionExpiryWarningModal />

          <SidebarProvider>
            <NotificationProvider>
              <ToastProvider position="top-right" maxToasts={5}>
                {/* Toast fonksiyonlarını provider'a bağla */}
                <ToastConnector />

                {/* Router */}
                <RouterProvider router={router} />
              </ToastProvider>
            </NotificationProvider>
          </SidebarProvider>
        </AuthProvider>
      </ThemeProvider>

      {/* React Query DevTools - Sadece Development */}
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <ReactQueryDevtools
            initialIsOpen={false}
            buttonPosition="bottom-left"
          />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
