import { ROUTE_PATHS } from './route-paths';
import { LayoutDashboard, Users, Shield, Package, Tags, Briefcase, ClipboardList, CreditCard, Building2, Warehouse, MonitorSmartphone, BarChart3, Bell, ScrollText, Settings, FilePlus2, ArrowRightLeft, MessageCircleWarning } from 'lucide-react';
import React from 'react';
import { ROUTE_PERMISSIONS } from '@/config/routePermissions';

export interface RouteMetadata {
  path: string;
  labelKey: string;
  permissions: string[];
  icon: React.ElementType;
}

export const ROUTE_METADATA: Record<string, RouteMetadata> = {
  dashboard: { path: ROUTE_PATHS.ADMIN_DASHBOARD, labelKey: 'dashboard', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_DASHBOARD] ?? [], icon: LayoutDashboard },
  users: { path: ROUTE_PATHS.USERS, labelKey: 'users', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.USERS] ?? [], icon: Users },
  roles: { path: ROUTE_PATHS.ROLES, labelKey: 'roles', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ROLES] ?? [], icon: Shield },
  products: { path: ROUTE_PATHS.ADMIN_PRODUCTS, labelKey: 'products', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_PRODUCTS] ?? [], icon: Package },
  categories: { path: ROUTE_PATHS.ADMIN_CATEGORIES, labelKey: 'categories', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_CATEGORIES] ?? [], icon: Tags },
  brands: { path: ROUTE_PATHS.ADMIN_BRANDS, labelKey: 'brands', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_BRANDS] ?? [], icon: Briefcase },
  orders: { path: ROUTE_PATHS.ADMIN_ORDERS, labelKey: 'orders', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_ORDERS] ?? [], icon: ClipboardList },
  payments: { path: ROUTE_PATHS.ADMIN_PAYMENTS, labelKey: 'payments', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_PAYMENTS] ?? [], icon: CreditCard },
  branches: { path: ROUTE_PATHS.ADMIN_BRANCHES, labelKey: 'branches', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_BRANCHES] ?? [], icon: Building2 },
  warehouses: { path: ROUTE_PATHS.ADMIN_WAREHOUSES, labelKey: 'warehouses', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_WAREHOUSES] ?? [], icon: Warehouse },
  inventory: { path: ROUTE_PATHS.ADMIN_INVENTORY, labelKey: 'inventory', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_INVENTORY] ?? [], icon: ClipboardList },
  batches: { path: ROUTE_PATHS.ADMIN_BATCHES, labelKey: 'batches', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_BATCHES] ?? [], icon: ClipboardList },
  purchaseRequests: { path: ROUTE_PATHS.ADMIN_PURCHASE_REQUESTS, labelKey: 'purchaseRequests', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_PURCHASE_REQUESTS] ?? [], icon: FilePlus2 },
  goodsReceipts: { path: ROUTE_PATHS.ADMIN_GOODS_RECEIPTS, labelKey: 'goodsReceipts', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_GOODS_RECEIPTS] ?? [], icon: FilePlus2 },
  stockTransfers: { path: ROUTE_PATHS.ADMIN_STOCK_TRANSFERS, labelKey: 'stockTransfers', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_STOCK_TRANSFERS] ?? [], icon: ArrowRightLeft },
  pos: { path: ROUTE_PATHS.POS, labelKey: 'pos', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.POS] ?? [], icon: MonitorSmartphone },
  reports: { path: ROUTE_PATHS.ADMIN_REPORTS, labelKey: 'reports', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_REPORTS] ?? [], icon: BarChart3 },
  reportExports: { path: ROUTE_PATHS.ADMIN_REPORT_EXPORTS, labelKey: 'reportExports', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_REPORT_EXPORTS] ?? [], icon: BarChart3 },
  notifications: { path: ROUTE_PATHS.ADMIN_NOTIFICATIONS, labelKey: 'notifications', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_NOTIFICATIONS] ?? [], icon: Bell },
  notificationPreferences: { path: ROUTE_PATHS.ADMIN_NOTIFICATION_PREFERENCES, labelKey: 'notificationPreferences', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_NOTIFICATION_PREFERENCES] ?? [], icon: Bell },
  notificationTemplates: { path: ROUTE_PATHS.ADMIN_NOTIFICATION_TEMPLATES, labelKey: 'notificationTemplates', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_NOTIFICATION_TEMPLATES] ?? [], icon: Bell },
  chatbotTickets: { path: ROUTE_PATHS.ADMIN_CHATBOT_TICKETS, labelKey: 'chatbotTickets', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_CHATBOT_TICKETS] ?? [], icon: MessageCircleWarning },
  auditLogs: { path: ROUTE_PATHS.ADMIN_AUDIT_LOGS, labelKey: 'auditLogs', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_AUDIT_LOGS] ?? [], icon: ScrollText },
  settings: { path: ROUTE_PATHS.ADMIN_SETTINGS, labelKey: 'settings', permissions: ROUTE_PERMISSIONS[ROUTE_PATHS.ADMIN_SETTINGS] ?? [], icon: Settings },
};

export const NAVIGATION_ITEMS = Object.values(ROUTE_METADATA);
