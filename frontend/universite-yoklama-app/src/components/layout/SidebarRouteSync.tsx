'use client';


import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile } from '@/hooks/useMediaQuery';


export function SidebarRouteSync() {
  const location = useLocation();
  const { setMobileOpen } = useSidebar();
  const isMobile = useIsMobile();
  const isFirstRender = useRef(true);

  useEffect(() => {
  
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (isMobile) {
      setMobileOpen(false);
    }
  }, [location.pathname, isMobile, setMobileOpen]);

  return null;
}

