import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

const asPaginated = <T>(items: T[]) => ({ items, meta: { page: 1, limit: 20, total: items.length, totalPages: 1 } });

export interface AdminRole {
  id: string;
  code?: string;
  name?: string;
  description?: string;
  scope?: string;
  isSystem?: boolean;
  isSystemRole?: boolean;
  userCount?: number;
  createdAt?: string;
  permissions?: Array<{ id?: string; code?: string; name?: string }>;
  rolePermissions?: Array<{
    id: string;
    permission: { id: string; code: string; name: string; module?: string; action?: string };
  }>;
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
  async get(id: string) {
    const res = await apiClient.get(`${API_ENDPOINTS.identity.roles}/${id}`);
    return unwrapResponse<AdminRole>(res.data);
  },
  async create(payload: { code?: string; name: string; description?: string; scope: string; isSystemRole?: boolean }) {
    const res = await apiClient.post(API_ENDPOINTS.identity.roles, payload);
    return unwrapResponse<AdminRole>(res.data);
  },
  async update(id: string, payload: { name?: string; description?: string; scope?: string; isSystemRole?: boolean }) {
    const res = await apiClient.patch(`${API_ENDPOINTS.identity.roles}/${id}`, payload);
    return unwrapResponse<AdminRole>(res.data);
  },
  async remove(id: string) {
    const res = await apiClient.delete(`${API_ENDPOINTS.identity.roles}/${id}`);
    return unwrapResponse<any>(res.data);
  },
  async assignPermissions(id: string, permissionIds: string[]) {
    const res = await apiClient.post(`${API_ENDPOINTS.identity.roles}/${id}/permissions`, { permissionIds });
    return unwrapResponse<any>(res.data);
  },
};

