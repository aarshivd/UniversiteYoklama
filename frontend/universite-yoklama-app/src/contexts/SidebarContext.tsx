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

  const isDesktop = useIsDesktop();

  useScrollLock(isMobileOpen);

  const isPrintingRef = useRef(false);

  useEffect(() => {
  
    const handleBeforePrint = () => {
   isPrintingRef.current = true; };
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

  useEffect(() => {
  
    if (!isDesktop && !isPrintingRef.current) {
      setIsCollapsed(true);
      setIsMobileOpen(false);
    }
  }, [isDesktop]);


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

