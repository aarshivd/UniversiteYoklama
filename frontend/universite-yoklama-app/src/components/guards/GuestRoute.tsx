'use client';


import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';
import { isDualRole } from '@/utils/constants';
import { Spinner } from '@/components/atoms/Spinner';

interface GuestRouteProps {
  readonly children: React.ReactNode;
}

interface LocationState {
  from?: {
    pathname: string;
  };
}

export function GuestRoute({ children }: GuestRouteProps) {
  const { isAuthenticated, isLoading, user, activeInterface } = useAuth();
  const location = useLocation();

  // İlk auth kontrolünün tamamlanıp tamamlanmadığını takip et
  // AUTH_START (login denemesi) sırasında loading spinner göstermeyi engeller
  const [initialCheckDone, setInitialCheckDone] = useState(false);

  useEffect(() => {
  
    if (!isLoading && !initialCheckDone) {
      setInitialCheckDone(true);
    }
  }, [isLoading, initialCheckDone]);

  // Sadece ilk auth kontrolü sırasında loading göster (sayfa ilk açıldığında)
  // Login denemesi sırasında (AUTH_START) form görünür kalır
  if (isLoading && !initialCheckDone) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mtu-gradient">
        <div className="text-center">
          <Spinner size="lg" variant="white" />
          <p className="mt-4 text-white/60">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Authenticated - redirect to dashboard
  if (isAuthenticated && user) {
    // Dual-role kullanıcı henüz arayüz seçmemişse
    if (isDualRole(user.userType) && !sessionStorage.getItem('mtu_active_interface')) {
      // Otomatik tercih varsa direkt ilgili arayüze geç
      const autoInterface = localStorage.getItem('mtu_auto_interface') as 'primary' | 'teacher' | null;
      if (autoInterface) {
        sessionStorage.setItem('mtu_active_interface', autoInterface);
        const autoPath = autoInterface === 'teacher'
          ? '/teacher/dashboard'
          : getDashboardPath(user.userType);
        return <Navigate to={autoPath} replace />;
      }
      return <Navigate to="/select-interface" replace />;
    }

    // Aktif arayüze göre doğru dashboard'a yönlendir
    const dashboardPath = activeInterface === 'teacher'
      ? '/teacher/dashboard'
      : getDashboardPath(user.userType);

    const state = location.state as LocationState | null;
    const from = state?.from?.pathname;

    // from yolu yeni kullanıcının rolüne uygunsa kullan, değilse dashboard'a yönlendir
    const rolePrefix = dashboardPath.split('/')[1]; // 'student', 'teacher', 'admin', etc.
    const redirectTo = (from && rolePrefix && from.startsWith(`/${rolePrefix}/`))
      ? from
      : dashboardPath;

    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}
