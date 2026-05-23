import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

export interface DashboardKpi { key: string; label?: string; value?: number | string; unit?: string; }
export interface ReportJob { id: string; reportType?: string; status?: string; branchId?: string; warehouseId?: string; createdAt?: string; completedAt?: string; filters?: any; exportUrl?: string; }
export interface ReportExport { id: string; reportJobId?: string; fileName?: string; fileType?: string; downloadUrl?: string; createdAt?: string; reportType?: string; }
export interface AuditLog { id: string; serviceName?: string; module?: string; action?: string; entityType?: string; entityId?: string; actorUserId?: string; beforeData?: any; afterData?: any; metadata?: any; createdAt?: string; }

export const dashboardApi = {
  async overview(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.reporting.dashboard, { params });
    return unwrapResponse<any>(res.data);
  },
};

export const reportApi = {
  async types() {
    const res = await apiClient.get(`${API_ENDPOINTS.reporting.reports}/types`);
    return unwrapResponse<{ items: Array<{ code: string; description?: string }> }>(res.data);
  },
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.reporting.reports, { params });
    return unwrapPaginatedResponse<ReportJob>(res.data);
  },
  async detail(id: string) {
    const res = await apiClient.get(`${API_ENDPOINTS.reporting.reports}/${id}`);
    return unwrapResponse<ReportJob>(res.data);
  },
  async create(payload: any) {
    const res = await apiClient.post(API_ENDPOINTS.reporting.reports, payload);
    return unwrapResponse<ReportJob>(res.data);
  },
  async process(id: string) {
    const res = await apiClient.post(`${API_ENDPOINTS.reporting.reports}/${id}/process`);
    return unwrapResponse<any>(res.data);
  },
};

export const reportExportApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.reporting.reportExports, { params });
    return unwrapPaginatedResponse<ReportExport>(res.data);
  },
  async detail(id: string) {
    const res = await apiClient.get(`${API_ENDPOINTS.reporting.reportExports}/${id}`);
    return unwrapResponse<ReportExport>(res.data);
  },
  async byReportJob(reportJobId: string, params: any = {}) {
    const res = await apiClient.get(`${API_ENDPOINTS.reporting.reportExports}/report/${reportJobId}`, { params });
    return unwrapPaginatedResponse<ReportExport>(res.data);
  },
  async download(id: string) {
    const res = await apiClient.get(`${API_ENDPOINTS.reporting.reportExports}/${id}/download`);
    return unwrapResponse<any>(res.data);
  },
};

export const auditLogApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.reporting.auditLogs, { params });
    return unwrapPaginatedResponse<AuditLog>(res.data);
  },
};
