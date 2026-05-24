/**
 * Permission constants based on backend seed.
 * Frontend permission checks are for UX only.
 * Backend remains the source of truth for authorization.
 */

export const PERMISSIONS = {
  ADMIN_ACCESS: 'admin.access',
  POS_ACCESS: 'pos.access',
  PERMISSION_MANAGE: 'permission.manage',

  // User Management
  USER_CREATE: 'user.create',
  USER_UPDATE: 'user.update',
  USER_VIEW: 'user.view',
  USER_DELETE: 'user.delete',

  // Role Management
  ROLE_MANAGE: 'role.manage',

  // Product
  PRODUCT_VIEW: 'product.view',
  PRODUCT_SEARCH: 'product.search',
  PRODUCT_CREATE: 'product.create',
  PRODUCT_UPDATE: 'product.update',
  PRODUCT_DELETE: 'product.delete',
  BRANCH_VIEW: 'branch.view',
  BRANCH_CREATE: 'branch.create',
  BRANCH_UPDATE: 'branch.update',
  BRANCH_DELETE: 'branch.delete',
  WAREHOUSE_VIEW: 'warehouse.view',
  ORDER_VIEW: 'order.view',
  ORDER_UPDATE: 'order.update',
  ORDER_CANCEL: 'order.cancel',
  PAYMENT_VIEW: 'payment.view',
  PAYMENT_UPDATE: 'payment.update',
  PAYMENT_REFUND: 'payment.refund',

  // Inventory Management
  INVENTORY_VIEW: 'inventory.view',
  INVENTORY_LOOKUP: 'inventory.lookup',
  INVENTORY_UPDATE: 'inventory.update',
  BATCH_VIEW: 'batch.view',
  BATCH_MANAGE: 'batch.manage',

  // POS (Point of Sale)
  POS_SELL: 'pos.sell',
  POS_REFUND: 'pos.refund',
  POS_ORDER_VIEW: 'pos_order.view',
  POS_ORDER_CREATE: 'pos_order.create',
  POS_ORDER_UPDATE: 'pos_order.update',
  POS_PAYMENT_VIEW: 'pos_payment.view',
  POS_PAYMENT_CREATE: 'pos_payment.create',
  POS_PAYMENT_UPDATE: 'pos_payment.update',
  POS_SHIFT_OPEN: 'pos.shift.open',
  POS_SHIFT_CLOSE: 'pos.shift.close',
  POS_SHIFT_VIEW: 'pos.shift.view',

  // Reporting
  REPORT_VIEW: 'report.view',
  REPORT_REVENUE: 'report.revenue',
  REPORT_SHIFT_REVENUE: 'report.shift_revenue',
  REPORT_EXPORT: 'report.export',
  AUDIT_VIEW: 'audit.view',

  // Customer
  CUSTOMER_VIEW: 'customer.view',
  CUSTOMER_CREATE: 'customer.create',
  CUSTOMER_ORDER_CREATE: 'customer.order.create',
  CUSTOMER_ORDER_VIEW_SELF: 'customer.order.view_self',
  CUSTOMER_ORDER_CANCEL_SELF: 'customer.order.cancel_self',
  CUSTOMER_PAYMENT_CREATE: 'customer.payment.create',
  CUSTOMER_PAYMENT_VIEW_SELF: 'customer.payment.view_self',
  CUSTOMER_PROFILE_VIEW_SELF: 'customer.profile.view_self',
  CUSTOMER_PROFILE_UPDATE_SELF: 'customer.profile.update_self',

  // Backward-compatible aliases
  ROLE_VIEW: 'role.manage',
  CATALOG_VIEW: 'product.view',
  CATALOG_CREATE: 'product.create',
  CATALOG_UPDATE: 'product.update',
  CATALOG_DELETE: 'product.delete',
  BRANCH_MANAGE: 'branch.update',
  WAREHOUSE_MANAGE: 'warehouse.view',
  PAYMENT_MANAGE: 'payment.update',
  INVENTORY_ADJUST: 'inventory.update',
  INVENTORY_TRANSFER: 'inventory.update',
  USER_DISABLE: 'user.delete',
  USER_ASSIGN_ROLE: 'user.update',
  USER_ASSIGN_SCOPE: 'user.update',
  USER_RESET_PASSWORD: 'user.update',
  SETTINGS_VIEW: 'admin.access',
  SETTINGS_MANAGE: 'admin.access',
  NOTIFICATION_VIEW: 'admin.access',
  NOTIFICATION_MANAGE: 'admin.access',
} as const;

export const USER_PERMISSIONS = [
  PERMISSIONS.USER_CREATE,
  PERMISSIONS.USER_UPDATE,
  PERMISSIONS.USER_VIEW,
] as const;

export const PRODUCT_PERMISSIONS = [
  PERMISSIONS.PRODUCT_VIEW,
  PERMISSIONS.PRODUCT_CREATE,
  PERMISSIONS.PRODUCT_UPDATE,
  PERMISSIONS.PRODUCT_DELETE,
] as const;

export const INVENTORY_PERMISSIONS = [
  PERMISSIONS.INVENTORY_VIEW,
  PERMISSIONS.INVENTORY_UPDATE,
] as const;

export const POS_PERMISSIONS = [
  PERMISSIONS.POS_SELL,
  PERMISSIONS.POS_REFUND,
] as const;

export const REPORT_PERMISSIONS = [
  PERMISSIONS.REPORT_VIEW,
  PERMISSIONS.REPORT_EXPORT,
] as const;

export const SETTINGS_PERMISSIONS = [
  PERMISSIONS.ADMIN_ACCESS,
] as const;
