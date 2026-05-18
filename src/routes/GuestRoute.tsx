import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTE_PATHS } from './route-paths';

interface GuestRouteProps {
  children: React.ReactNode;
}

const GuestRoute: React.FC<GuestRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoadingCurrentUser, canAccessAdmin, canAccessPos } = useAuth();
  const location = useLocation();

  if (isLoadingCurrentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    const from = (location.state as any)?.from?.pathname;
    if (from) {
      return <Navigate to={from} replace />;
    }
    if (canAccessAdmin()) {
      return <Navigate to={ROUTE_PATHS.ADMIN_DASHBOARD} replace />;
    }
    if (canAccessPos()) {
      return <Navigate to={ROUTE_PATHS.POS} replace />;
    }
    return <Navigate to={ROUTE_PATHS.HOME} replace />;
  }

  return <>{children}</>;
};

export default GuestRoute;
