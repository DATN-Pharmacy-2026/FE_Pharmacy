import { PERMISSIONS } from './permissions';
import { ROUTE_PATHS } from '@routes/route-paths';

export const DASHBOARD_KPI_DEFS = [
  { key: 'today_revenue', title: 'Today Revenue', description: 'Revenue across selected branch.', unit: '₫' },
  { key: 'online_orders', title: 'Online Orders', description: 'Pending ecommerce orders.', unit: '' },
  { key: 'pos_orders', title: 'POS Orders', description: 'Sales from branch terminals.', unit: '' },
  { key: 'low_stock', title: 'Low Stock Items', description: 'Items below threshold in warehouse.', unit: '' },
  { key: 'expiring_soon', title: 'Expiring Soon', description: 'Batches expiring within 30 days.', unit: '' },
  { key: 'pending_transfers', title: 'Pending Transfers', description: 'Awaiting receipt or approval.', unit: '' },
  { key: 'inventory_value', title: 'Inventory Value', description: 'Total value of current stock.', unit: '₫' },
  { key: 'active_branches', title: 'Active Branches', description: 'Total reachable branch stores.', unit: '' },
];

export const DASHBOARD_QUICK_ACTIONS = [
  { 
    label: 'Go to Products', 
    path: ROUTE_PATHS.PRODUCTS, 
    permissions: [], 
    color: 'blue' 
  },
  { 
    label: 'Open POS', 
    path: ROUTE_PATHS.POS, 
    permissions: [PERMISSIONS.POS_SELL], 
    color: 'indigo' 
  },
  { 
    label: 'View Inventory', 
    path: ROUTE_PATHS.INVENTORY, 
    permissions: [PERMISSIONS.INVENTORY_VIEW], 
    color: 'emerald' 
  },
  { 
    label: 'Create Transfer', 
    path: ROUTE_PATHS.INVENTORY, // Will deep link later
    permissions: [PERMISSIONS.INVENTORY_TRANSFER], 
    color: 'amber' 
  },
  { 
    label: 'View Reports', 
    path: ROUTE_PATHS.REPORTS, 
    permissions: [PERMISSIONS.REPORT_VIEW], 
    color: 'purple' 
  },
  { 
    label: 'Platform Settings', 
    path: ROUTE_PATHS.SETTINGS, 
    permissions: [PERMISSIONS.SETTINGS_MANAGE], 
    color: 'slate' 
  },
];

export const DASHBOARD_OPERATION_DEFS = [
  { key: 'pos', label: 'POS System' },
  { key: 'inventory', label: 'Inventory Sync' },
  { key: 'ecommerce', label: 'Online Store' },
  { key: 'transfer', label: 'Stock Transfer' },
  { key: 'notification', label: 'Alert Service' },
];
