// ═══════════════════════════════════════════════════════════════════════════════
// SCREEN READER ANNOUNCE COMPONENT
// Accessibility: Announces dynamic content changes to screen readers
// ═══════════════════════════════════════════════════════════════════════════════

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import type { ReactNode } from 'react';

type Politeness = 'polite' | 'assertive';

interface AnnounceContextValue {
  /** Announce a message to screen readers */
  announce: (message: string, politeness?: Politeness) => void;
  /** Announce a success message */
  announceSuccess: (message: string) => void;
  /** Announce an error message (assertive) */
  announceError: (message: string) => void;
}

const AnnounceContext = createContext<AnnounceContextValue | null>(null);

/**
 * Hook to access screen reader announcement functions
 */
export function useAnnounce(): AnnounceContextValue {
  const context = useContext(AnnounceContext);
  if (!context) {
    throw new Error('useAnnounce must be used within an AnnounceProvider');
  }
  return context;
}

interface AnnounceProviderProps {
  children: ReactNode;
  /** Delay before clearing announcements (ms) */
  clearDelay?: number;
}

/**
 * Provider component for screen reader announcements
 */
export function AnnounceProvider({
  children,
  clearDelay = 1000,
}: AnnounceProviderProps) {
  const [politeMessage, setPoliteMessage] = useState<string>('');
  const [assertiveMessage, setAssertiveMessage] = useState<string>('');
  const [announcementId, setAnnouncementId] = useState(0);

  // Clear messages after delay
  useEffect(() => {
  
    if (politeMessage || assertiveMessage) {
      const timer = setTimeout(() => {
  
        setPoliteMessage('');
        setAssertiveMessage('');
      }, clearDelay);
      return () => clearTimeout(timer);
    }
  }, [politeMessage, assertiveMessage, clearDelay, announcementId]);

  const announce = useCallback((message: string, politeness: Politeness = 'polite') => {
  
    // Clear first to ensure re-announcement of same message
    if (politeness === 'polite') {
      setPoliteMessage('');
    } else {
      setAssertiveMessage('');
    }

    // Use requestAnimationFrame to ensure DOM update
    requestAnimationFrame(() => {
  
      if (politeness === 'polite') {
        setPoliteMessage(message);
      } else {
        setAssertiveMessage(message);
      }
      setAnnouncementId((prev) => prev + 1);
    });
  }, []);

  const announceSuccess = useCallback((message: string) => {
  
    announce(message, 'polite');
  }, [announce]);

  const announceError = useCallback((message: string) => {
  
    announce(message, 'assertive');
  }, [announce]);

  const contextValue: AnnounceContextValue = {
    announce,
    announceSuccess,
    announceError,
  };

  return (
    <AnnounceContext.Provider value={contextValue}>
      {children}

      {/* Polite announcements - for non-urgent updates */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeMessage}
      </div>

      {/* Assertive announcements - for urgent updates/errors */}
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveMessage}
      </div>
    </AnnounceContext.Provider>
  );
}

export default AnnounceProvider;
