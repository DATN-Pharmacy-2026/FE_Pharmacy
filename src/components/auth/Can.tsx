import React from 'react';
import { usePermission } from '@hooks/usePermission';

interface CanProps {
  roles?: string | string[];
  permissions?: string | string[];
  requireAllPermissions?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Component that conditionally renders its children based on user permissions.
 */
const Can: React.FC<CanProps> = ({
  roles,
  permissions,
  requireAllPermissions = false,
  fallback = null,
  children,
}) => {
  const { canAccess } = usePermission();

  const allowed = canAccess({
    roles,
    permissions,
    requireAllPermissions,
  });

  if (!allowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export default Can;
