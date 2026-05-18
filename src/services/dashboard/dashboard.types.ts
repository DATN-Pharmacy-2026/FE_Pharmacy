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

export interface DashboardOverviewParams {
  branchId?: string | null;
  warehouseId?: string | null;
  startDate?: string;
  endDate?: string;
}
