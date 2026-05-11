// ═══════════════════════════════════════════════════════════════
// APP - ROOT APPLICATION COMPONENT
// MTÜ Yoklama Sistemi - Ana Uygulama Bileşeni
// ═══════════════════════════════════════════════════════════════

import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { TimezoneProvider } from '@/contexts/TimezoneContext';
import { FeatureFlagsProvider } from '@/contexts/FeatureFlagsContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/contexts/SidebarContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { ToastProvider, ToastConnector } from '@/components/molecules/Toast';
import { SessionExpiryWarningModal } from '@/components/auth/SessionExpiryWarningModal';
import { SkipLinks } from '@/components/atoms/SkipLinks';
import { AnnounceProvider } from '@/components/atoms/ScreenReaderAnnounce';
import { queryClient } from '@/lib/queryClient';
import { router } from '@/router';
import type { Language } from '@/i18n';

// ═══════════════════════════════════════════════════════════════
// APP COMPONENT
// ═══════════════════════════════════════════════════════════════

/**
 * App - Ana uygulama bileşeni
 *
 * Provider Hiyerarşisi (dıştan içe):
 * 1. QueryClientProvider - React Query veri yönetimi
 * 2. ThemeProvider - Tema (açık/koyu mod) yönetimi
 * 3. LanguageProvider - Çoklu dil (TR/EN/AR) ve RTL yönetimi
 * 4. AnnounceProvider - Screen reader bildirimleri
 * 5. AuthProvider - Kimlik doğrulama durumu
 * 6. SidebarProvider - Sidebar açık/kapalı durumu
 * 7. NotificationProvider - Uygulama bildirimleri
 * 8. ToastProvider - Toast mesajları
 * 9. RouterProvider - Sayfa yönlendirme
 */

/** Backend'e dil tercihini senkronize et (best-effort, fire & forget) */
function handleLanguageChange(_lang: Language) {
  // Backend doesn't currently support storing user language preferences
  // This function is kept for future use.
}
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider onLanguageChange={handleLanguageChange}>
          <TimezoneProvider>
          <FeatureFlagsProvider>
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
          </FeatureFlagsProvider>
          </TimezoneProvider>
        </LanguageProvider>
      </ThemeProvider>

    </QueryClientProvider>
  );
}
