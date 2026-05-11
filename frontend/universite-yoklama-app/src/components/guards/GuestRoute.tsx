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

  const [initialCheckDone, setInitialCheckDone] = useState(false);

  useEffect(() => {
  
    if (!isLoading && !initialCheckDone) {
      setInitialCheckDone(true);
    }
  }, [isLoading, initialCheckDone]);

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

  if (isAuthenticated && user) {
    if (isDualRole(user.userType) && !sessionStorage.getItem('mtu_active_interface')) {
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

    const dashboardPath = activeInterface === 'teacher'
      ? '/teacher/dashboard'
      : getDashboardPath(user.userType);

    const state = location.state as LocationState | null;
    const from = state?.from?.pathname;

    const rolePrefix = dashboardPath.split('/')[1];
    const redirectTo = (from && rolePrefix && from.startsWith(`/${rolePrefix}/`))
      ? from
      : dashboardPath;

    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}

