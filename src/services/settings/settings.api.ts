import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

export interface SettingItem { id: string; key: string; value: any; group?: string; module?: string; branchId?: string; warehouseId?: string; updatedAt?: string; }

export const settingApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.reporting.settings, { params });
    return unwrapPaginatedResponse<SettingItem>(res.data);
  },
  async update(id: string, payload: Partial<SettingItem>) {
    const res = await apiClient.patch(`${API_ENDPOINTS.reporting.settings}/${id}`, payload);
    return unwrapResponse<SettingItem>(res.data);
  },
};
