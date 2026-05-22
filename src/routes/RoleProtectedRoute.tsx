import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/auth.context';
import { UserRole } from '@/contexts/auth.context';

interface RoleProtectedRouteProps {
  element: React.ReactElement;
  requiredRole: UserRole | UserRole[];
}

const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({ element, requiredRole }) => {
  const { isAuthenticated, userRole, loading } = useAuth();

  // Show loading while checking authentication
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/choose-role" replace />;
  }

  // Check if user has required role
  const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  if (!userRole || !roles.includes(userRole)) {
    return <Navigate to="/choose-role" replace />;
  }

  // If all checks pass, render the element
  return element;
};

export default RoleProtectedRoute;
