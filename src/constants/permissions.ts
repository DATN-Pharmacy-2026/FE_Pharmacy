/**
 * Permission constants based on backend seed.
 * Frontend permission checks are for UX only.
 * Backend remains the source of truth for authorization.
 */

export const PERMISSIONS = {
  ADMIN_ACCESS: 'admin.access',
  POS_ACCESS: 'pos.access',

  // User Management
  USER_CREATE: 'user.create',
  USER_UPDATE: 'user.update',
  USER_VIEW: 'user.view',
  USER_DISABLE: 'user.disable',
  USER_ASSIGN_ROLE: 'user.assign_role',
  USER_ASSIGN_SCOPE: 'user.assign_scope',
  USER_RESET_PASSWORD: 'user.reset_password',

  // Role Management
  ROLE_VIEW: 'role.view',
  ROLE_MANAGE: 'role.manage',

  // Product / Catalog
  CATALOG_VIEW: 'catalog.view',
  CATALOG_CREATE: 'catalog.create',
  CATALOG_UPDATE: 'catalog.update',
  CATALOG_DELETE: 'catalog.delete',
  BRANCH_VIEW: 'branch.view',
  BRANCH_MANAGE: 'branch.manage',
  WAREHOUSE_VIEW: 'warehouse.view',
  WAREHOUSE_MANAGE: 'warehouse.manage',
  ORDER_VIEW: 'order.view',
  ORDER_UPDATE: 'order.update',
  ORDER_CANCEL: 'order.cancel',
  PAYMENT_VIEW: 'payment.view',
  PAYMENT_MANAGE: 'payment.manage',

  // Inventory Management
  INVENTORY_VIEW: 'inventory.view',
  INVENTORY_LOOKUP: 'inventory.lookup',
  INVENTORY_ADJUST: 'inventory.adjust',
  INVENTORY_TRANSFER: 'inventory.transfer',
  BATCH_VIEW: 'batch.view',
  BATCH_MANAGE: 'batch.manage',

  // POS (Point of Sale)
  POS_SELL: 'pos.sell',
  POS_REFUND: 'pos.refund',
  POS_SHIFT_OPEN: 'pos.shift.open',
  POS_SHIFT_CLOSE: 'pos.shift.close',
  POS_SHIFT_VIEW: 'pos.shift.view',

  // Reporting
  REPORT_VIEW: 'report.view',
  REPORT_EXPORT: 'report.export',
  AUDIT_VIEW: 'audit.view',

  // Settings
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_MANAGE: 'settings.manage',

  // Notification
  NOTIFICATION_VIEW: 'notification.view',
  NOTIFICATION_MANAGE: 'notification.manage',
} as const;

export const USER_PERMISSIONS = [
  PERMISSIONS.USER_CREATE,
  PERMISSIONS.USER_UPDATE,
  PERMISSIONS.USER_VIEW,
] as const;

export const PRODUCT_PERMISSIONS = [
  PERMISSIONS.CATALOG_VIEW,
  PERMISSIONS.CATALOG_CREATE,
  PERMISSIONS.CATALOG_UPDATE,
  PERMISSIONS.CATALOG_DELETE,
] as const;

export const INVENTORY_PERMISSIONS = [
  PERMISSIONS.INVENTORY_VIEW,
  PERMISSIONS.INVENTORY_ADJUST,
  PERMISSIONS.INVENTORY_TRANSFER,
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
  PERMISSIONS.SETTINGS_MANAGE,
] as const;
