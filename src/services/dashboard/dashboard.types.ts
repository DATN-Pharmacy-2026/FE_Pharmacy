export interface DashboardKpi {
  key: string;
  title: string;
  value: string | number;
  description: string;
  trend?: {
    value: number;
    isUp: boolean;
    label: string;
  };
  icon?: string;
  unit?: string;
}

export interface OperationStatus {
  key: string;
  label: string;
  status: 'ready' | 'pending' | 'no_data' | 'error';
  message: string;
}

export interface DashboardRecentActivityItem {
  id: string;
  actorUserId: string;
  branchId?: string;
  warehouseId?: string;
  serviceName: string;
  module: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export interface DashboardOverview {
  kpis: DashboardKpi[];
  operationStatus: OperationStatus[];
  recentActivity: DashboardRecentActivityItem[];
}

export interface DashboardRevenueSummary {
  totalRevenue: number;
  posRevenue: number;
  onlineRevenue: number;
  otherRevenue: number;
}

export interface DashboardDailyRevenueItem {
  date: string;
  label: string;
  posRevenue: number;
  onlineRevenue: number;
  otherRevenue: number;
  totalRevenue: number;
  orderCount: number;
}

export interface DashboardRevenueOverview {
  summary: DashboardRevenueSummary;
  dailyRevenue: DashboardDailyRevenueItem[];
  revenueTarget?: number;
}

export interface DashboardOverviewParams {
  branchId?: string | null;
  warehouseId?: string | null;
  startDate?: string;
  endDate?: string;
}

export interface DashboardRevenueOverviewParams {
  branchId?: string | null;
  dateFrom: string;
  dateTo: string;
}
