import React from 'react';
import { usePermission } from '@hooks/usePermission';
import AccessDeniedPage from '@pages/access-denied/AccessDeniedPage';

interface PermissionGuardProps {
  roles?: string | string[];
  permissions?: string[];
  mode?: 'all' | 'any';
  fallback?: React.ReactNode;
  hideWhenDenied?: boolean;
  children: React.ReactNode;
}

/**
 * Page-level guard that checks user permissions before rendering children.
 * If access is denied, renders the AccessDeniedPage.
 */
const PermissionGuard: React.FC<PermissionGuardProps> = ({
  roles,
  permissions,
  mode = 'all',
  fallback,
  hideWhenDenied = false,
  children,
}) => {
  const { canAccess } = usePermission();

  const allowed = canAccess({
    roles,
    permissions,
    requireAllPermissions: mode === 'all',
  });

  if (!allowed) {
    if (hideWhenDenied) return null;
    if (fallback) return <>{fallback}</>;
    return <AccessDeniedPage />;
  }

  return <>{children}</>;
};

export default PermissionGuard;
