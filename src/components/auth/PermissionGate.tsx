import React from 'react';
import PermissionGuard from './PermissionGuard';

interface PermissionGateProps {
  permissions: string[];
  mode?: 'all' | 'any';
  fallback?: React.ReactNode;
  hideWhenDenied?: boolean;
  children: React.ReactNode;
  testId?: string;
}

const PermissionGate: React.FC<PermissionGateProps> = ({
  permissions,
  mode = 'all',
  fallback = null,
  hideWhenDenied = true,
  children,
  testId,
}) => (
  <div data-testid={testId}>
    <PermissionGuard
      permissions={permissions}
      mode={mode}
      fallback={fallback}
      hideWhenDenied={hideWhenDenied}
    >
      {children}
    </PermissionGuard>
  </div>
);

export default PermissionGate;
