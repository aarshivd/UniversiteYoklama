// ═══════════════════════════════════════════════════════════════
// WEB VITALS - Performance Monitoring
// MTÜ Yoklama Sistemi - Performans İzleme
// ═══════════════════════════════════════════════════════════════

import type { Metric } from 'web-vitals';

/**
 * Web Vitals callback tipi
 */
export type WebVitalsCallback = (metric: Metric) => void;

/**
 * Web Vitals metrikleri:
 * - CLS (Cumulative Layout Shift): Görsel stabilite
 * - INP (Interaction to Next Paint): Etkileşim yanıt süresi
 * - FCP (First Contentful Paint): İlk içerik render süresi
 * - LCP (Largest Contentful Paint): En büyük içerik render süresi
 * - TTFB (Time to First Byte): Sunucu yanıt süresi
 *
 * @param onReport - Metrik raporlama callback fonksiyonu
 *
 * @example
 * ```typescript
 * // Konsola logla
 * reportWebVitals(logWebVitals);
 *
 * // Custom handler
 * reportWebVitals((metric) => {
 *   console.log(metric.name, metric.value);
 * });
 * ```
 */
export async function reportWebVitals(
  onReport?: WebVitalsCallback
): Promise<void> {
  if (!onReport || typeof onReport !== 'function') {
    return;
  }

  try {
    const { onCLS, onINP, onFCP, onLCP, onTTFB } = await import('web-vitals');

    // Core Web Vitals
    onCLS(onReport); // Cumulative Layout Shift
    onINP(onReport); // Interaction to Next Paint (FID yerine)
    onLCP(onReport); // Largest Contentful Paint

    // Other Web Vitals
    onFCP(onReport); // First Contentful Paint
    onTTFB(onReport); // Time to First Byte
  } catch (error) {
    // Web Vitals yüklenemezse sessizce devam et
    if (import.meta.env.DEV) {
      console.warn('[Web Vitals] Yüklenemedi:', error);
    }
  }
}

// ═══════════════════════════════════════════════════════════════
// HAZIR CALLBACK FONKSİYONLARI
// ═══════════════════════════════════════════════════════════════

/**
 * Konsola loglama için hazır callback
 * Development ortamında performans metriklerini görmek için kullanılır
 *
 * @example
 * ```typescript
 * reportWebVitals(logWebVitals);
 * ```
 */
export const logWebVitals: WebVitalsCallback = (metric) => {
  const rating = metric.rating;
  const ratingEmoji = rating === 'good' ? '✅' : rating === 'needs-improvement' ? '⚠️' : '❌';

  console.log(
    `[Web Vitals] ${ratingEmoji} ${metric.name}:`,
    {
      value: metric.value.toFixed(2),
      rating: metric.rating,
      delta: metric.delta.toFixed(2),
      id: metric.id,
    }
  );
};

/**
 * Analytics endpoint'e gönderme için hazır callback
 * Production'da performans verilerini toplamak için kullanılır
 *
 * @example
 * ```typescript
 * reportWebVitals(sendToAnalytics);
 * ```
 */
export const sendToAnalytics: WebVitalsCallback = (metric) => {
  const body = JSON.stringify({
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    delta: metric.delta,
    id: metric.id,
    navigationType: metric.navigationType,
    timestamp: Date.now(),
  });

  // Beacon API ile gönder (sayfa kapanırken bile çalışır)
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/analytics/vitals', body);
  } else {
    // Fallback: fetch ile gönder
    fetch('/api/analytics/vitals', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => {
      // Sessizce başarısız ol
    });
  }
};

/**
 * Threshold'ları kontrol eden callback
 * Kötü performans durumunda uyarı verir
 *
 * @example
 * ```typescript
 * reportWebVitals(alertOnPoorPerformance);
 * ```
 */
export const alertOnPoorPerformance: WebVitalsCallback = (metric) => {
  if (metric.rating === 'poor') {
    console.warn(
      `[Web Vitals] ⚠️ Kötü performans tespit edildi: ${metric.name}`,
      {
        value: metric.value.toFixed(2),
        threshold: getThreshold(metric.name),
      }
    );
  }
};

/**
 * Metrik için threshold değerini döndürür
 */
function getThreshold(name: string): string {
  const thresholds: Record<string, string> = {
    CLS: '> 0.25',
    INP: '> 500ms',
    LCP: '> 4000ms',
    FCP: '> 3000ms',
    TTFB: '> 1800ms',
  };
  return thresholds[name] || 'N/A';
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FONKSİYONLARI
// ═══════════════════════════════════════════════════════════════

/**
 * Birden fazla callback'i birleştiren yardımcı fonksiyon
 *
 * @example
 * ```typescript
 * reportWebVitals(combineCallbacks(logWebVitals, sendToAnalytics));
 * ```
 */
export function combineCallbacks(
  ...callbacks: WebVitalsCallback[]
): WebVitalsCallback {
  return (metric: Metric) => {
    callbacks.forEach((callback) => {
      try {
        callback(metric);
      } catch (error) {
        console.error('[Web Vitals] Callback hatası:', error);
      }
    });
  };
}

/**
 * Belirli metrikleri filtreleyen yardımcı fonksiyon
 *
 * @example
 * ```typescript
 * // Sadece Core Web Vitals'ı logla
 * reportWebVitals(filterMetrics(['CLS', 'INP', 'LCP'], logWebVitals));
 * ```
 */
export function filterMetrics(
  metricNames: string[],
  callback: WebVitalsCallback
): WebVitalsCallback {
  return (metric: Metric) => {
    if (metricNames.includes(metric.name)) {
      callback(metric);
    }
  };
}

export default reportWebVitals;
