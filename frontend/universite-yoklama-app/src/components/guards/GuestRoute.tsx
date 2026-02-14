'use client';

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';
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
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking auth
  if (isLoading) {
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
    const dashboardPath = getDashboardPath(user.userType);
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
