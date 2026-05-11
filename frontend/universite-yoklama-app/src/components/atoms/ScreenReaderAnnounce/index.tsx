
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

  announce: (message: string, politeness?: Politeness) => void;

  announceSuccess: (message: string) => void;

  announceError: (message: string) => void;
}

const AnnounceContext = createContext<AnnounceContextValue | null>(null);


export function useAnnounce(): AnnounceContextValue {
  const context = useContext(AnnounceContext);
  if (!context) {
    throw new Error('useAnnounce must be used within an AnnounceProvider');
  }
  return context;
}

interface AnnounceProviderProps {
  children: ReactNode;

  clearDelay?: number;
}


export function AnnounceProvider({
  children,
  clearDelay = 1000,
}: AnnounceProviderProps) {
  const [politeMessage, setPoliteMessage] = useState<string>('');
  const [assertiveMessage, setAssertiveMessage] = useState<string>('');
  const [announcementId, setAnnouncementId] = useState(0);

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
  
    if (politeness === 'polite') {
      setPoliteMessage('');
    } else {
      setAssertiveMessage('');
    }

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

      {}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeMessage}
      </div>

      {}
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

