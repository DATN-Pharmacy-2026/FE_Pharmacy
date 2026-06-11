import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTE_PATHS } from './route-paths';
import AccessDeniedPage from '@pages/access-denied/AccessDeniedPage';
import { resolveDeniedRoute } from '@utils/access-control';

interface AdminRouteProps {
  children: React.ReactNode;
}

const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoadingCurrentUser, canAccessAdmin, user } = useAuth();
  const location = useLocation();

  if (isLoadingCurrentUser) {
    return (
      <div data-testid="app-auth-loading" className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`${ROUTE_PATHS.LOGIN}?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  if (!canAccessAdmin()) {
    const deniedRedirect = resolveDeniedRoute(user, 'admin');
    if (deniedRedirect) {
      return <Navigate to={deniedRedirect} replace />;
    }
    return <AccessDeniedPage />;
  }

  return <>{children}</>;
};

export default AdminRoute;
