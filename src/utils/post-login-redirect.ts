import { AuthUser } from '@services/auth/auth.types';
import { ROUTE_PATHS } from '@routes/route-paths';

const normalizeRoleCodes = (roles: AuthUser['roles'] | undefined): string[] =>
  Array.isArray(roles)
    ? roles
        .map((role) => (typeof role === 'string' ? role : role?.code))
        .filter((roleCode): roleCode is string => Boolean(roleCode))
    : [];

const normalizePermissions = (permissions: AuthUser['permissions'] | undefined): string[] =>
  Array.isArray(permissions)
    ? permissions.filter((permission): permission is string => Boolean(permission))
    : [];

export const resolvePostLoginRoute = (user: AuthUser): string => {
  const roleCodes = normalizeRoleCodes(user.roles);
  const permissions = normalizePermissions(user.permissions);

  const isAdmin =
    user.isSystemAdmin ||
    roleCodes.includes('SUPER_ADMIN') ||
    roleCodes.includes('ADMIN') ||
    permissions.includes('*') ||
    permissions.includes('admin.access');
  if (isAdmin) return ROUTE_PATHS.ADMIN_DASHBOARD;

  const isPharmacist =
    roleCodes.includes('PHARMACIST') ||
    permissions.includes('pos.access');
  if (isPharmacist) return ROUTE_PATHS.POS_SALE;

  const isCustomer =
    roleCodes.includes('CUSTOMER') ||
    permissions.includes('customer.order.view_self');
  if (isCustomer) return ROUTE_PATHS.MY_ORDERS;

  return ROUTE_PATHS.HOME;
};

