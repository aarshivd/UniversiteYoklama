// ═══════════════════════════════════════════════════════════════
// TEST SETUP - Vitest / Jest-DOM Configuration
// MTÜ Yoklama Sistemi - Test Altyapısı
// ═══════════════════════════════════════════════════════════════

// Testing library için DOM matchers (kurulduğunda aktif edilecek)
// import '@testing-library/jest-dom';

// ═══════════════════════════════════════════════════════════════
// BROWSER API MOCKS
// ═══════════════════════════════════════════════════════════════

/**
 * matchMedia mock - Responsive tasarım testleri için
 * Tailwind CSS breakpoint'leri ve media query testlerinde kullanılır
 */
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

/**
 * ResizeObserver mock - Layout/Chart testleri için
 * Recharts ve responsive komponentler için gerekli
 */
class ResizeObserverMock implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
window.ResizeObserver = ResizeObserverMock;

/**
 * IntersectionObserver mock - Lazy loading ve görünürlük testleri için
 * Infinite scroll ve lazy image loading için gerekli
 */
class IntersectionObserverMock implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}
window.IntersectionObserver = IntersectionObserverMock;

/**
 * MutationObserver mock - DOM değişiklik testleri için
 */
class MutationObserverMock implements MutationObserver {
  observe(): void {}
  disconnect(): void {}
  takeRecords(): MutationRecord[] {
    return [];
  }
}
window.MutationObserver = MutationObserverMock;

/**
 * scrollTo mock - Scroll davranışı testleri için
 */
Object.defineProperty(window, 'scrollTo', {
  writable: true,
  value: (): void => {},
});

/**
 * scrollIntoView mock - Element scroll testleri için
 */
Element.prototype.scrollIntoView = (): void => {};

// ═══════════════════════════════════════════════════════════════
// STORAGE MOCKS
// ═══════════════════════════════════════════════════════════════

/**
 * localStorage ve sessionStorage mock'u
 * Token saklama ve kullanıcı tercihleri testleri için
 */
const createStorageMock = (): Storage => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string): string | null => store[key] ?? null,
    setItem: (key: string, value: string): void => {
      store[key] = value;
    },
    removeItem: (key: string): void => {
      delete store[key];
    },
    clear: (): void => {
      store = {};
    },
    get length(): number {
      return Object.keys(store).length;
    },
    key: (index: number): string | null => Object.keys(store)[index] ?? null,
  };
};

const localStorageMock = createStorageMock();
const sessionStorageMock = createStorageMock();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });
Object.defineProperty(window, 'sessionStorage', { value: sessionStorageMock });

// ═══════════════════════════════════════════════════════════════
// NAVIGATOR MOCKS
// ═══════════════════════════════════════════════════════════════

/**
 * Clipboard API mock - Kopyalama işlemleri için
 * QR kod paylaşımı ve link kopyalama testleri
 */
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: (): Promise<void> => Promise.resolve(),
    readText: (): Promise<string> => Promise.resolve(''),
    write: (): Promise<void> => Promise.resolve(),
    read: (): Promise<ClipboardItems> => Promise.resolve([]),
  },
  writable: true,
});

/**
 * Geolocation API mock - Konum tabanlı özellikler için
 */
Object.defineProperty(navigator, 'geolocation', {
  value: {
    getCurrentPosition: (success: PositionCallback): void => {
      const coords = {
        latitude: 38.3552,
        longitude: 38.3095,
        accuracy: 100,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON() {
          return {
            latitude: this.latitude,
            longitude: this.longitude,
            accuracy: this.accuracy,
            altitude: this.altitude,
            altitudeAccuracy: this.altitudeAccuracy,
            heading: this.heading,
            speed: this.speed,
          };
        },
      };
      const timestamp = Date.now();
      const position: GeolocationPosition = {
        coords,
        timestamp,
        toJSON() {
          return {
            coords: coords.toJSON(),
            timestamp,
          };
        },
      };
      success(position);
    },
    watchPosition: (): number => 0,
    clearWatch: (): void => {},
  },
  writable: true,
});

/**
 * MediaDevices mock - Kamera erişimi için (QR Scanner)
 */
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: (): Promise<MediaStream> =>
      Promise.resolve({
        getTracks: () => [],
        getVideoTracks: () => [],
        getAudioTracks: () => [],
        addTrack: () => {},
        removeTrack: () => {},
        clone: () => ({}) as MediaStream,
        active: true,
        id: 'mock-stream',
        onaddtrack: null,
        onremovetrack: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      } as unknown as MediaStream),
    enumerateDevices: (): Promise<MediaDeviceInfo[]> => Promise.resolve([]),
    getDisplayMedia: (): Promise<MediaStream> => Promise.reject(new Error('Not supported')),
    getSupportedConstraints: () => ({}),
    ondevicechange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  },
  writable: true,
});

// ═══════════════════════════════════════════════════════════════
// URL & BLOB MOCKS
// ═══════════════════════════════════════════════════════════════

/**
 * URL.createObjectURL mock - Dosya/Blob işlemleri için
 * PDF export ve QR kod görüntüleme testleri
 */
if (typeof URL.createObjectURL === 'undefined') {
  Object.defineProperty(URL, 'createObjectURL', {
    value: (): string => 'blob:mock-url-' + Math.random().toString(36).slice(2),
  });
}

if (typeof URL.revokeObjectURL === 'undefined') {
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: (): void => {},
  });
}

// ═══════════════════════════════════════════════════════════════
// CANVAS MOCK (Recharts ve QR Code için)
// ═══════════════════════════════════════════════════════════════

/**
 * Canvas getContext mock - Chart ve QR render testleri için
 */
HTMLCanvasElement.prototype.getContext = function (
  this: HTMLCanvasElement,
  contextId: string
): RenderingContext | null {
  if (contextId === '2d') {
    return {
      fillRect: () => {},
      clearRect: () => {},
      getImageData: () => ({ data: new Uint8ClampedArray(4) }),
      putImageData: () => {},
      createImageData: () => ({ data: new Uint8ClampedArray(4), width: 0, height: 0 }),
      setTransform: () => {},
      resetTransform: () => {},
      drawImage: () => {},
      save: () => {},
      restore: () => {},
      scale: () => {},
      rotate: () => {},
      translate: () => {},
      transform: () => {},
      fillText: () => {},
      strokeText: () => {},
      measureText: () => ({ width: 0 }),
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      clip: () => {},
      stroke: () => {},
      fill: () => {},
      arc: () => {},
      arcTo: () => {},
      rect: () => {},
      quadraticCurveTo: () => {},
      bezierCurveTo: () => {},
      isPointInPath: () => false,
      createLinearGradient: () => ({
        addColorStop: () => {},
      }),
      createRadialGradient: () => ({
        addColorStop: () => {},
      }),
      createPattern: () => null,
      canvas: this,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      miterLimit: 10,
      font: '10px sans-serif',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      shadowBlur: 0,
      shadowColor: 'rgba(0, 0, 0, 0)',
      shadowOffsetX: 0,
      shadowOffsetY: 0,
    } as unknown as CanvasRenderingContext2D;
  }
  return null;
} as typeof HTMLCanvasElement.prototype.getContext;

/**
 * Canvas toDataURL mock - Görüntü export testleri için
 */
HTMLCanvasElement.prototype.toDataURL = (): string => 'data:image/png;base64,mock';

/**
 * Canvas toBlob mock - Blob export testleri için
 */
HTMLCanvasElement.prototype.toBlob = function (
  callback: BlobCallback,
  _type?: string,
  _quality?: number
): void {
  setTimeout(() => {
    callback(new Blob(['mock'], { type: 'image/png' }));
  }, 0);
};

// ═══════════════════════════════════════════════════════════════
// ANIMATION MOCKS
// ═══════════════════════════════════════════════════════════════

/**
 * requestAnimationFrame mock - Animasyon testleri için
 */
if (typeof window.requestAnimationFrame === 'undefined') {
  window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
    return window.setTimeout(() => callback(Date.now()), 16);
  };
}

if (typeof window.cancelAnimationFrame === 'undefined') {
  window.cancelAnimationFrame = (id: number): void => {
    window.clearTimeout(id);
  };
}

/**
 * Web Animations API mock - Framer Motion için
 */
Element.prototype.animate = function (): Animation {
  return {
    finished: Promise.resolve({} as Animation),
    cancel: () => {},
    play: () => {},
    pause: () => {},
    reverse: () => {},
    finish: () => {},
    updatePlaybackRate: () => {},
    commitStyles: () => {},
    persist: () => {},
    currentTime: 0,
    startTime: 0,
    playState: 'finished',
    playbackRate: 1,
    pending: false,
    id: '',
    effect: null,
    timeline: null,
    replaceState: 'active',
    onfinish: null,
    oncancel: null,
    onremove: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  } as unknown as Animation;
};

// ═══════════════════════════════════════════════════════════════
// FETCH MOCK (Opsiyonel - gerektiğinde override edilebilir)
// ═══════════════════════════════════════════════════════════════

/**
 * Global fetch mock - API testleri için temel yapı
 * Her test kendi mock'unu override edebilir
 */
const originalFetch = global.fetch;

export const mockFetch = (response: unknown, status = 200): void => {
  global.fetch = (): Promise<Response> =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(response),
      text: () => Promise.resolve(JSON.stringify(response)),
      blob: () => Promise.resolve(new Blob()),
      headers: new Headers(),
      redirected: false,
      statusText: 'OK',
      type: 'basic',
      url: '',
      clone: () => ({}) as Response,
      body: null,
      bodyUsed: false,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
      formData: () => Promise.resolve(new FormData()),
    } as Response);
};

export const restoreFetch = (): void => {
  global.fetch = originalFetch;
};

// ═══════════════════════════════════════════════════════════════
// CONSOLE CONFIGURATION
// ═══════════════════════════════════════════════════════════════

/**
 * Console warning suppression - Gereksiz uyarıları filtrele
 * React 19 ve test ortamı için bilinen uyarıları gizle
 */
const originalError = console.error;
const originalWarn = console.warn;

console.error = (...args: unknown[]): void => {
  const message = args[0];
  if (
    typeof message === 'string' &&
    (message.includes('Warning: ReactDOM.render') ||
      message.includes('Warning: An update to') ||
      message.includes('act(...)') ||
      message.includes('Warning: useLayoutEffect') ||
      message.includes('Not implemented: navigation'))
  ) {
    return;
  }
  originalError.apply(console, args);
};

console.warn = (...args: unknown[]): void => {
  const message = args[0];
  if (
    typeof message === 'string' &&
    (message.includes('componentWillMount') ||
      message.includes('componentWillReceiveProps') ||
      message.includes('componentWillUpdate'))
  ) {
    return;
  }
  originalWarn.apply(console, args);
};

// ═══════════════════════════════════════════════════════════════
// GLOBAL TEST UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Tüm mock'ları sıfırlar
 * afterEach veya beforeEach içinde kullanılabilir
 */
export const resetAllMocks = (): void => {
  localStorageMock.clear();
  sessionStorageMock.clear();
  restoreFetch();
};

/**
 * Storage'ları sıfırlar
 */
export const resetStorage = (): void => {
  localStorageMock.clear();
  sessionStorageMock.clear();
};

/**
 * Test için delay helper
 */
export const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Async işlemlerin tamamlanmasını bekler
 */
export const flushPromises = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));
