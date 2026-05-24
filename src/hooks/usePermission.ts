import { useAuth } from './useAuth';
import { 
  normalizeRoles,
  normalizePermissions,
  hasRole, 
  hasPermission, 
  hasAnyPermission, 
  hasAllPermissions, 
  canAccess,
  CanAccessOptions
} from '@utils/permission';

export const usePermission = () => {
  const { user, isAuthenticated } = useAuth();

  return {
    user,
    isAuthenticated,
    isSystemAdmin: user?.isSystemAdmin || false,
    roles: normalizeRoles(user?.roles),
    permissions: normalizePermissions(user?.permissions),
    
    hasRole: (roles: string | string[]) => hasRole(user, roles),
    hasPermission: (permissions: string | string[]) =>
      Array.isArray(permissions)
        ? hasAnyPermission(user, permissions)
        : hasPermission(user, permissions),
    hasAnyPermission: (permissions: string | string[]) => hasAnyPermission(user, permissions),
    hasAllPermissions: (permissions: string | string[]) => hasAllPermissions(user, permissions),
    canAccess: (options: CanAccessOptions) => canAccess(user, options),
  };
};
