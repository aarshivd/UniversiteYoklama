'use client';

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { hasAnyRole, hasMinRole } from '@/utils/helpers';
import { Spinner } from '@/components/atoms/Spinner';
import type { UserRole } from '@/utils/constants';

interface ProtectedRouteProps {
  readonly children: React.ReactNode;
  readonly allowedRoles?: UserRole[];
  readonly minRole?: UserRole;
  readonly redirectTo?: string;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  minRole,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mtu-gray-50 dark:bg-mtu-navy-950">
        <div className="text-center">
          <Spinner size="lg" variant="primary" />
          <p className="mt-4 text-mtu-gray-500 dark:text-mtu-gray-400">
            Yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated - redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // Check role-based access
  if (allowedRoles && !hasAnyRole(user.userType, allowedRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Check minimum role level
  if (minRole && !hasMinRole(user.userType, minRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
