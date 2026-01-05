'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS, BREAKPOINTS } from '@/utils/constants';
import { getFromStorage, setToStorage } from '@/utils/helpers';

interface SidebarContextValue {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  isHovered: boolean;
  setCollapsed: (collapsed: boolean) => void;
  toggleCollapsed: () => void;
  setMobileOpen: (open: boolean) => void;
  toggleMobileOpen: () => void;
  setHovered: (hovered: boolean) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}

interface SidebarProviderProps {
  children: ReactNode;
}

export function SidebarProvider({ children }: SidebarProviderProps) {
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getFromStorage(STORAGE_KEYS.SIDEBAR_COLLAPSED, false)
  );
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Auto-collapse on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < BREAKPOINTS.LG) {
        setIsCollapsed(true);
        setIsMobileOpen(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    const handleRouteChange = () => {
      setIsMobileOpen(false);
    };

    window.addEventListener('popstate', handleRouteChange);
    return () => window.removeEventListener('popstate', handleRouteChange);
  }, []);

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
    // Prevent body scroll when mobile menu is open
    document.body.style.overflow = open ? 'hidden' : '';
  }, []);

  const toggleMobileOpen = useCallback(() => {
    setIsMobileOpen((prev) => {
      const newValue = !prev;
      document.body.style.overflow = newValue ? 'hidden' : '';
      return newValue;
    });
  }, []);

  const setHovered = useCallback((hovered: boolean) => {
    setIsHovered(hovered);
  }, []);

  return (
    <SidebarContext.Provider
      value={{
        isCollapsed,
        isMobileOpen,
        isHovered,
        setCollapsed,
        toggleCollapsed,
        setMobileOpen,
        toggleMobileOpen,
        setHovered,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}
