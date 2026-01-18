// ═══════════════════════════════════════════════════════════════
// LOADING SCREEN COMPONENT
// MTÜ Yoklama Sistemi - Application Loading State
// ═══════════════════════════════════════════════════════════════

/**
 * LoadingScreen - Uygulama yüklenirken gösterilen tam ekran loading komponenti
 *
 * Kullanım alanları:
 * - React Suspense fallback
 * - İlk uygulama yüklemesi
 * - Lazy loaded route'lar
 *
 * Örnek:
 * ```tsx
 * <Suspense fallback={<LoadingScreen />}>
 *   <App />
 * </Suspense>
 * ```
 */
export function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-mtu-primary via-mtu-primary to-mtu-secondary">
      <div className="text-center">
        {/* Logo */}
        <div className="w-20 h-20 mx-auto mb-6">
          <img
            src="/mtu-logo.png"
            alt="MTÜ Logo"
            className="w-full h-full object-contain animate-pulse"
            onError={(e) => {
              // Logo yüklenemezse placeholder göster
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
            }}
          />
          {/* Fallback logo (SVG) */}
          <div className="w-full h-full items-center justify-center hidden first:flex">
            <svg
              className="w-16 h-16 text-white animate-pulse"
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 14l9-5-9-5-9 5 9 5z" />
              <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222"
              />
            </svg>
          </div>
        </div>

        {/* Spinner */}
        <div className="relative w-10 h-10 mx-auto mb-4">
          {/* Outer ring */}
          <div className="absolute inset-0 border-3 border-white/20 rounded-full" />
          {/* Spinning ring */}
          <div className="absolute inset-0 border-3 border-transparent border-t-white rounded-full animate-spin" />
        </div>

        {/* Loading Text */}
        <p className="text-white/80 text-sm font-medium">
          Yükleniyor...
        </p>

        {/* MTÜ Branding */}
        <p className="mt-6 text-white/50 text-xs">
          MTÜ Yoklama Sistemi
        </p>
      </div>
    </div>
  );
}

export default LoadingScreen;
