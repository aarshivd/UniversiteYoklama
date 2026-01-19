// ═══════════════════════════════════════════════════════════════
// APP - ROOT APPLICATION COMPONENT
// MTÜ Yoklama Sistemi - Ana Uygulama Bileşeni
// ═══════════════════════════════════════════════════════════════

import React, { lazy, Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/contexts/SidebarContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { ToastProvider, ToastConnector } from '@/components/molecules/Toast';
import { SessionExpiryWarningModal } from '@/components/auth/SessionExpiryWarningModal';
import { SkipLinks } from '@/components/atoms/SkipLinks';
import { AnnounceProvider } from '@/components/atoms/ScreenReaderAnnounce';
import { queryClient } from '@/lib/queryClient';
import { router } from '@/router';

// ═══════════════════════════════════════════════════════════════
// REACT QUERY DEVTOOLS (Sadece Development)
// ═══════════════════════════════════════════════════════════════

const ReactQueryDevtools = lazy(() =>
  import('@tanstack/react-query-devtools').then((d) => ({
    default: d.ReactQueryDevtools as React.ComponentType<{
      initialIsOpen?: boolean;
      buttonPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    }>,
  }))
);

// ═══════════════════════════════════════════════════════════════
// APP COMPONENT
// ═══════════════════════════════════════════════════════════════

/**
 * App - Ana uygulama bileşeni
 *
 * Provider Hiyerarşisi (dıştan içe):
 * 1. QueryClientProvider - React Query veri yönetimi
 * 2. ThemeProvider - Tema (açık/koyu mod) yönetimi
 * 3. AnnounceProvider - Screen reader bildirimleri
 * 4. AuthProvider - Kimlik doğrulama durumu
 * 5. SidebarProvider - Sidebar açık/kapalı durumu
 * 6. NotificationProvider - Uygulama bildirimleri
 * 7. ToastProvider - Toast mesajları
 * 8. RouterProvider - Sayfa yönlendirme
 */
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AnnounceProvider>
          {/* Skip Links - Keyboard accessibility */}
          <SkipLinks />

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
        </AnnounceProvider>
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
