'use client';


import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '@/utils/constants';
import { getFromStorage, setToStorage } from '@/utils/helpers';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { useScrollLock } from '@/hooks/useScrollLock';

// ============================================================================
// TYPES
// ============================================================================

interface SidebarContextValue {
  /** Desktop sidebar daraltma durumu */
  isCollapsed: boolean;
  /** Mobile drawer açık durumu */
  isMobileOpen: boolean;
  /** Desktop sidebar hover durumu */
  isHovered: boolean;
  /** Collapsed durumunu ayarla (localStorage'a kaydeder) */
  setCollapsed: (collapsed: boolean) => void;
  /** Collapsed durumunu toggle et */
  toggleCollapsed: () => void;
  /** Mobile drawer durumunu ayarla */
  setMobileOpen: (open: boolean) => void;
  /** Mobile drawer durumunu toggle et */
  toggleMobileOpen: () => void;
  /** Hover durumunu ayarla */
  setHovered: (hovered: boolean) => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const SidebarContext = createContext<SidebarContextValue | null>(null);

/**
 * Sidebar context hook
 * @throws Error if used outside SidebarProvider
 */
export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}

// ============================================================================
// PROVIDER
// ============================================================================

interface SidebarProviderProps {
  children: ReactNode;
}

/**
 * Sidebar state provider
 *
 * Features:
 * - localStorage persistence for collapsed state
 * - Auto-collapse on mobile via useIsDesktop hook
 * - Scroll lock when mobile drawer is open
 * - Memoized context value for performance
 */
export function SidebarProvider({ children }: SidebarProviderProps) {
  // State
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getFromStorage(STORAGE_KEYS.SIDEBAR_COLLAPSED, false)
  );
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Hooks
  const isDesktop = useIsDesktop();

  // Mobile menu açıkken scroll'u kilitle
  useScrollLock(isMobileOpen);

  // Ref to track print preview state
  const isPrintingRef = useRef(false);

  useEffect(() => {
  
    const handleBeforePrint = () => {
   isPrintingRef.current = true; };
    // Firefox might fire afterprint early or sometimes resize hits first.
    // We delay release slightly to ensure resize events from print ending are caught.
    const handleAfterPrint = () => {
   setTimeout(() => {
   isPrintingRef.current = false; }, 100); };
    
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
  
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  // Mobile'a geçişte sidebar'ı kapat
  useEffect(() => {
  
    if (!isDesktop && !isPrintingRef.current) {
      setIsCollapsed(true);
      setIsMobileOpen(false);
    }
  }, [isDesktop]);

  // =========================================================================
  // CALLBACKS
  // =========================================================================

  const setCollapsed = useCallback((collapsed: boolean) => {
  
    setIsCollapsed(collapsed);
    setToStorage(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed);
  }, []);

  const toggleCollapsed = useCallback(() => {
  
    setIsCollapsed((prev) => {
  
      const newValue = !prev;
      setToStorage(STORAGE_KEYS.SIDEBAR_COLLAPSED, newValue);
      return newValue;
    });
  }, []);

  const setMobileOpen = useCallback((open: boolean) => {
  
    setIsMobileOpen(open);
  }, []);

  const toggleMobileOpen = useCallback(() => {
  
    setIsMobileOpen((prev) => !prev);
  }, []);

  const setHovered = useCallback((hovered: boolean) => {
  
    setIsHovered(hovered);
  }, []);

  // =========================================================================
  // MEMOIZED VALUE
  // =========================================================================

  const value = useMemo(
    () => ({
      isCollapsed,
      isMobileOpen,
      isHovered,
      setCollapsed,
      toggleCollapsed,
      setMobileOpen,
      toggleMobileOpen,
      setHovered,
    }),
    [
      isCollapsed,
      isMobileOpen,
      isHovered,
      setCollapsed,
      toggleCollapsed,
      setMobileOpen,
      toggleMobileOpen,
      setHovered,
    ]
  );

  return (
    <SidebarContext.Provider value={value}>
      {children}
    </SidebarContext.Provider>
  );
}
