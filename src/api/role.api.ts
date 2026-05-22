import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

const asPaginated = <T>(items: T[]) => ({ items, meta: { page: 1, limit: 20, total: items.length, totalPages: 1 } });

export interface AdminRole {
  id: string;
  code?: string;
  name?: string;
  description?: string;
  isSystem?: boolean;
  createdAt?: string;
  permissions?: Array<{ id?: string; code?: string; name?: string }>;
}

export interface AdminPermission {
  id: string;
  code?: string;
  name?: string;
  description?: string;
}

export const roleApi = {
  async list(params: Record<string, any> = {}) {
    const res = await apiClient.get(API_ENDPOINTS.identity.roles, { params });
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? asPaginated<AdminRole>(payload) : unwrapPaginatedResponse<AdminRole>(payload);
  },
  async listPermissions(params: Record<string, any> = {}) {
    const res = await apiClient.get(API_ENDPOINTS.identity.permissions, { params });
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? payload as AdminPermission[] : (payload?.items || []);
  },
};

