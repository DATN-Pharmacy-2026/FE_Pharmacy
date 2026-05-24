import { AuthUser } from '@services/auth/auth.types';

/**
 * Normalizes roles from various backend formats into a clean string array.
 */
export const normalizeRoles = (roles: any): string[] => {
  if (!roles) return [];
  if (Array.isArray(roles)) {
    return roles
      .map((r: any) => (typeof r === 'string' ? r : r.code || r.name))
      .filter(Boolean);
  }
  return [];
};

/**
 * Normalizes permissions from various backend formats into a clean string array.
 */
export const normalizePermissions = (permissions: any): string[] => {
  if (!permissions) return [];
  if (Array.isArray(permissions)) {
    return permissions
      .map((p: any) => (typeof p === 'string' ? p : p.code || p.name))
      .filter(Boolean);
  }
  return [];
};

const dedupe = (values: string[]): string[] => [...new Set(values.filter(Boolean))];
const splitPermissionExpression = (permissionExpression: string): string[] =>
  permissionExpression
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);

const getUserRoleCodes = (user: AuthUser | null): string[] => {
  if (!user) return [];
  return normalizeRoles(user.roles);
};

const getUserPermissions = (user: AuthUser | null): string[] => {
  if (!user) return [];
  return dedupe(normalizePermissions(user.permissions));
};

export interface CanAccessOptions {
  roles?: string | string[];
  permissions?: string | string[];
  requireAllPermissions?: boolean;
}

/**
 * Checks if a user has a specific role.
 */
export const hasRole = (user: AuthUser | null, roles: string | string[]): boolean => {
  if (!user) return false;
  if (user.isSystemAdmin) return true;

  const userRoles = getUserRoleCodes(user);
  const requiredRoles = Array.isArray(roles) ? roles : [roles];

  return requiredRoles.some((role) => userRoles.includes(role));
};

/**
 * Checks if a user has at least one of the required permissions.
 */
export const hasAnyPermission = (user: AuthUser | null, permissions: string | string[]): boolean => {
  if (!user) return false;
  if (user.isSystemAdmin) return true;

  const userPermissions = getUserPermissions(user);
  const requiredPermissions = Array.isArray(permissions) ? permissions : [permissions];

  if (requiredPermissions.length === 0) return true;
  if (userPermissions.includes('*')) return true;

  return requiredPermissions.some((permissionExpression) => {
    const alternatives = splitPermissionExpression(permissionExpression);
    if (alternatives.length === 0) return false;
    return alternatives.some((permission) => userPermissions.includes(permission));
  });
};

/**
 * Checks if a user has all of the required permissions.
 */
export const hasAllPermissions = (user: AuthUser | null, permissions: string | string[]): boolean => {
  if (!user) return false;
  if (user.isSystemAdmin) return true;

  const userPermissions = getUserPermissions(user);
  const requiredPermissions = Array.isArray(permissions) ? permissions : [permissions];

  if (requiredPermissions.length === 0) return true;
  if (userPermissions.includes('*')) return true;

  return requiredPermissions.every((permissionExpression) => {
    const alternatives = splitPermissionExpression(permissionExpression);
    if (alternatives.length === 0) return true;
    return alternatives.some((permission) => userPermissions.includes(permission));
  });
};

/**
 * Shorthand for hasAnyPermission.
 */
export const hasPermission = (user: AuthUser | null, permission: string): boolean => {
  return hasAnyPermission(user, [permission]);
};

/**
 * General check function for roles and permissions.
 * Checks roles OR permissions by default.
 */
export const canAccess = (user: AuthUser | null, options: CanAccessOptions): boolean => {
  if (!user) return false;
  if (user.isSystemAdmin) return true;

  const { roles, permissions, requireAllPermissions = false } = options;

  // If roles are specified and user has at least one, allow access
  if (roles && hasRole(user, roles)) {
    return true;
  }

  // If permissions are specified, check them
  if (permissions) {
    if (requireAllPermissions) {
      return hasAllPermissions(user, permissions);
    }
    return hasAnyPermission(user, permissions);
  }

  // If neither are specified, but user is authenticated, allow access (default to true for auth users)
  if (!roles && !permissions) {
    return true;
  }

  return false;
};

/**
 * Security Note:
 * Frontend permission checks are for UX only.
 * Backend remains the source of truth for authorization.
 */
