import { DashboardOverview } from './dashboard.types';

export const MOCK_DASHBOARD_OVERVIEW: DashboardOverview = {
  kpis: [
    { 
      key: 'today_revenue', 
      title: 'Today Revenue', 
      value: '0 ₫', 
      description: 'Revenue across selected branch.',
      trend: { value: 0, isUp: true, label: 'vs yesterday' }
    },
    { 
      key: 'online_orders', 
      title: 'Online Orders', 
      value: 0, 
      description: 'Pending ecommerce orders.' 
    },
    { 
      key: 'pos_orders', 
      title: 'POS Orders', 
      value: 0, 
      description: 'Sales from branch terminals.' 
    },
    { 
      key: 'low_stock', 
      title: 'Low Stock Items', 
      value: 0, 
      description: 'Items below threshold in warehouse.' 
    },
    { 
      key: 'expiring_soon', 
      title: 'Expiring Soon', 
      value: 0, 
      description: 'Batches expiring within 30 days.' 
    },
    { 
      key: 'pending_transfers', 
      title: 'Pending Transfers', 
      value: 0, 
      description: 'Awaiting receipt or approval.' 
    },
    { 
      key: 'inventory_value', 
      title: 'Inventory Value', 
      value: '0 ₫', 
      description: 'Total value of current stock.' 
    },
    { 
      key: 'active_branches', 
      title: 'Active Branches', 
      value: 0, 
      description: 'Total reachable branch stores.' 
    },
  ],
  operationStatus: [
    { key: 'pos', label: 'POS System', status: 'pending', message: 'Terminal setup required' },
    { key: 'inventory', label: 'Inventory Sync', status: 'no_data', message: 'Awaiting sync' },
    { key: 'ecommerce', label: 'Online Store', status: 'ready', message: 'Online' },
    { key: 'transfer', label: 'Stock Transfer', status: 'no_data', message: 'No active transfers' },
    { key: 'notification', label: 'Alert Service', status: 'ready', message: 'Operational' },
  ],
  recentActivity: []
};
