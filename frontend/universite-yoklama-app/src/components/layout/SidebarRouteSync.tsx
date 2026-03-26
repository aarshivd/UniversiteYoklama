'use client';


import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile } from '@/hooks/useMediaQuery';

/**
 * SidebarRouteSync - Route değişikliklerini dinler ve mobile sidebar'ı kapatır
 *
 * Bu component DashboardLayout içinde render edilmeli.
 * SidebarProvider, RouterProvider'ın dışında olduğu için useLocation kullanamaz.
 * Bu component Router içinde çalışarak route değişikliklerini SidebarContext'e iletir.
 *
 * @example
 * ```tsx
 * // DashboardLayout içinde:
 * <SidebarRouteSync />
 * <Sidebar />
 * ```
 */
export function SidebarRouteSync() {
  const location = useLocation();
  const { setMobileOpen } = useSidebar();
  const isMobile = useIsMobile();
  const isFirstRender = useRef(true);

  useEffect(() => {
  
    // İlk renderda kapanma işlemi yapma
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Route değiştiğinde mobile menu'yü kapat
    if (isMobile) {
      setMobileOpen(false);
    }
  }, [location.pathname, isMobile, setMobileOpen]);

  return null;
}
