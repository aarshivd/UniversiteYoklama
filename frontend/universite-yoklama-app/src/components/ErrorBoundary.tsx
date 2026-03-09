// ═══════════════════════════════════════════════════════════════
// ERROR BOUNDARY COMPONENT
// MTÜ Yoklama Sistemi - Global Error Handling
// ═══════════════════════════════════════════════════════════════

import { Component, type ReactNode, type ErrorInfo } from 'react';
import * as Sentry from '@sentry/react';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface Props {
  /** Alt komponentler */
  children: ReactNode;
  /** Özel hata UI'ı (opsiyonel) */
  fallback?: ReactNode;
}

interface State {
  /** Hata durumu */
  hasError: boolean;
  /** Yakalanan hata */
  error: Error | null;
}

// ═══════════════════════════════════════════════════════════════
// ERROR BOUNDARY CLASS COMPONENT
// ═══════════════════════════════════════════════════════════════

/**
 * ErrorBoundary - React uygulamasında yakalanmayan hataları yakalar
 *
 * Kullanım:
 * ```tsx
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 *
 * // Veya özel fallback ile:
 * <ErrorBoundary fallback={<CustomErrorPage />}>
 *   <App />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  /**
   * Hata oluştuğunda state'i günceller
   * React lifecycle metodu
   */
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  /**
   * Hata detaylarını loglar
   * Production'da analytics/error tracking servisine gönderilebilir
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[ErrorBoundary] Uygulama hatası:', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });

    // Production'da Sentry'e gönder
    if (import.meta.env.PROD) {
      Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } });
    }
  }

  /**
   * Sayfayı yeniden yükler
   */
  private handleReload = (): void => {
    window.location.reload();
  };

  /**
   * Hata durumunu sıfırlar ve tekrar dener
   */
  private handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      // Özel fallback varsa onu kullan
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Varsayılan hata UI'ı
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
          <div className="max-w-md w-full text-center">
            {/* Hata İkonu */}
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            {/* Başlık */}
            <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              Bir Hata Oluştu
            </h1>

            {/* Açıklama */}
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Üzgünüz, beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin veya tekrar deneyin.
            </p>

            {/* Butonlar */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleRetry}
                className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Tekrar Dene
              </button>
              <button
                onClick={this.handleReload}
                className="px-6 py-3 bg-mtu-primary text-white rounded-xl font-medium hover:bg-mtu-primary/90 transition-colors"
              >
                Sayfayı Yenile
              </button>
            </div>

            {/* Development modunda hata detayları */}
            {import.meta.env.DEV && this.state.error && (
              <details className="mt-6 text-left">
                <summary className="cursor-pointer text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300">
                  Hata Detayları (Geliştirici)
                </summary>
                <div className="mt-2 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-auto">
                  <p className="text-sm font-medium text-red-600 dark:text-red-400 mb-2">
                    {this.state.error.message}
                  </p>
                  <pre className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                    {this.state.error.stack}
                  </pre>
                </div>
              </details>
            )}

            {/* MTÜ Footer */}
            <p className="mt-8 text-xs text-gray-400 dark:text-gray-500">
              MTÜ Yoklama Sistemi
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
