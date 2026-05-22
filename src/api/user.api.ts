import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

const asPaginated = <T>(items: T[]) => ({ items, meta: { page: 1, limit: 20, total: items.length, totalPages: 1 } });

export interface AdminUser {
  id: string;
  username?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  roleCode?: string;
  roleIds?: string[];
  branchId?: string;
  warehouseId?: string;
  status?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface UserMutationPayload {
  fullName?: string;
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  roleIds?: string[];
  roleCode?: string;
  branchId?: string;
  warehouseId?: string;
  status?: string;
  isActive?: boolean;
}

export const userApi = {
  async list(params: Record<string, any> = {}) {
    const res = await apiClient.get(API_ENDPOINTS.identity.users, { params });
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? asPaginated<AdminUser>(payload) : unwrapPaginatedResponse<AdminUser>(payload);
  },
  async create(payload: UserMutationPayload) {
    const res = await apiClient.post(API_ENDPOINTS.identity.users, payload);
    return unwrapResponse<AdminUser>(res.data);
  },
  async update(id: string, payload: UserMutationPayload) {
    const res = await apiClient.patch(`${API_ENDPOINTS.identity.users}/${id}`, payload);
    return unwrapResponse<AdminUser>(res.data);
  },
  async remove(id: string) {
    await apiClient.delete(`${API_ENDPOINTS.identity.users}/${id}`);
  },
  async setActive(id: string, isActive: boolean) {
    const res = await apiClient.patch(`${API_ENDPOINTS.identity.users}/${id}`, { isActive });
    return unwrapResponse<AdminUser>(res.data);
  },
  async resetPassword(id: string) {
    const res = await apiClient.post(`${API_ENDPOINTS.identity.users}/${id}/reset-password`);
    return unwrapResponse(res.data);
  },
  async assignRole(id: string, roleIds?: string[], roleCode?: string) {
    const payload: Record<string, any> = {};
    if (roleIds?.length) payload.roleIds = roleIds;
    if (roleCode) payload.roleCode = roleCode;
    const res = await apiClient.post(`${API_ENDPOINTS.identity.users}/${id}/roles`, payload);
    return unwrapResponse(res.data);
  },
};
