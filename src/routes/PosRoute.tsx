import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTE_PATHS } from './route-paths';
import AccessDeniedPage from '@pages/access-denied/AccessDeniedPage';
import { resolveDeniedRoute } from '@utils/access-control';

interface PosRouteProps {
  children: React.ReactNode;
}

const PosRoute: React.FC<PosRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoadingCurrentUser, canAccessPos, user } = useAuth();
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

  if (!canAccessPos()) {
    const deniedRedirect = resolveDeniedRoute(user, 'pos');
    if (deniedRedirect) {
      return <Navigate to={deniedRedirect} replace />;
    }
    return <AccessDeniedPage />;
  }

  return <>{children}</>;
};

export default PosRoute;
