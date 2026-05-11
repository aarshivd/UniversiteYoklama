// ═══════════════════════════════════════════════════════════════
// MAIN ENTRY POINT
// MTÜ Yoklama Sistemi - React Application Bootstrap
// ═══════════════════════════════════════════════════════════════

import * as Sentry from '@sentry/react';
import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { reportWebVitals, logWebVitals } from './reportWebVitals';
import './styles/index.css';

// ═══════════════════════════════════════════════════════════════
// ERROR TRACKING — Sentry (production only)
// ═══════════════════════════════════════════════════════════════

const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
const isRealDsn = sentryDsn && !sentryDsn.includes('__SET_IN_CI') && sentryDsn.startsWith('https://');
if (import.meta.env.PROD && isRealDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
  });
}

// ═══════════════════════════════════════════════════════════════
// ROOT ELEMENT CHECK
// ═══════════════════════════════════════════════════════════════

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error(
    '[MTÜ Yoklama] Root element bulunamadı. index.html dosyasında <div id="root"></div> olduğundan emin olun.'
  );
}

// ═══════════════════════════════════════════════════════════════
// APPLICATION RENDER
// ═══════════════════════════════════════════════════════════════

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<LoadingScreen />}>
        <App />
      </Suspense>
    </ErrorBoundary>
  </StrictMode>
);

// ═══════════════════════════════════════════════════════════════
// PERFORMANCE MONITORING
// ═══════════════════════════════════════════════════════════════

// Development ortamında Web Vitals metriklerini konsola logla
if (import.meta.env.DEV) {
  reportWebVitals(logWebVitals);
}
