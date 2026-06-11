import { ROUTE_PATHS } from '@routes/route-paths';
import type { AuthUser } from '@services/auth/auth.types';
import { normalizePermissions, normalizeRoles } from './permission';

export const ADMIN_ROLE_CODES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] as const;
export const POS_ROLE_CODES = [
  ...ADMIN_ROLE_CODES,
  'STAFF',
  'PHARMACIST',
  'POS_STAFF',
  'EMPLOYEE',
  'CASHIER',
  'BRANCH_MANAGER',
] as const;
export const CUSTOMER_ROLE_CODES = ['CUSTOMER'] as const;

const ADMIN_PERMISSION_CODES = [
  '*',
  'admin.access',
  'dashboard.admin.view',
  'user.manage',
  'user.view',
  'role.manage',
];

const POS_PERMISSION_CODES = [
  '*',
  'pos.access',
  'pos.sell',
  'pos.shift.view',
  'pos_order.view',
  'pos_payment.view',
  'inventory.lookup',
  'inventory.view',
];

const CUSTOMER_PERMISSION_CODES = ['customer.order.view_self', 'customer.profile.view_self'];

const hasAnyValue = (source: string[], expected: readonly string[]) =>
  expected.some((value) => source.includes(value));

export const getRoleCodes = (user: AuthUser | null | undefined): string[] =>
  normalizeRoles(user?.roles);

export const getPermissionCodes = (user: AuthUser | null | undefined): string[] =>
  normalizePermissions(user?.permissions);

export const isAdminUser = (user: AuthUser | null | undefined): boolean => {
  if (!user) return false;
  if (user.isSystemAdmin || user.access?.canAccessAdmin) return true;
  return (
    hasAnyValue(getRoleCodes(user), ADMIN_ROLE_CODES) ||
    hasAnyValue(getPermissionCodes(user), ADMIN_PERMISSION_CODES)
  );
};

export const isPosUser = (user: AuthUser | null | undefined): boolean => {
  if (!user) return false;
  if (user.isSystemAdmin || user.access?.canAccessPos) return true;
  return (
    hasAnyValue(getRoleCodes(user), POS_ROLE_CODES) ||
    hasAnyValue(getPermissionCodes(user), POS_PERMISSION_CODES)
  );
};

export const isCustomerUser = (user: AuthUser | null | undefined): boolean => {
  if (!user) return false;
  return (
    hasAnyValue(getRoleCodes(user), CUSTOMER_ROLE_CODES) ||
    hasAnyValue(getPermissionCodes(user), CUSTOMER_PERMISSION_CODES)
  );
};

export const resolveDefaultAppRoute = (user: AuthUser): string => {
  if (isAdminUser(user)) return ROUTE_PATHS.ADMIN_DASHBOARD;
  if (isPosUser(user)) return ROUTE_PATHS.POS_DASHBOARD;
  if (isCustomerUser(user)) return ROUTE_PATHS.MY_ORDERS;
  return ROUTE_PATHS.FORBIDDEN;
};

export const resolveDeniedRoute = (user: AuthUser | null | undefined, area: 'admin' | 'pos'): string | null => {
  if (!user) return ROUTE_PATHS.LOGIN;
  if (area === 'admin' && isPosUser(user)) return ROUTE_PATHS.POS_DASHBOARD;
  if (area === 'pos' && isAdminUser(user)) return ROUTE_PATHS.POS_DASHBOARD;
  return null;
};
