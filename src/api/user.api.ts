import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

const asPaginated = <T>(items: T[]) => ({ items, meta: { page: 1, limit: 20, total: items.length, totalPages: 1 } });

const normalizeUserList = (payload: any) => {
  if (Array.isArray(payload)) return asPaginated<AdminUser>(payload);
  if (Array.isArray(payload?.items) && payload.meta) return payload;
  if (Array.isArray(payload?.data) && payload.pagination) {
    const page = Number(payload.pagination.page ?? 1);
    const limit = Number(payload.pagination.limit ?? payload.data.length ?? 20);
    const total = Number(payload.pagination.total ?? payload.data.length);
    return {
      items: payload.data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / Math.max(1, limit))),
      },
    };
  }
  return unwrapPaginatedResponse<AdminUser>(payload);
};

export interface AdminUser {
  id: string;
  username?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  roleCode?: string;
  roleName?: string;
  roles?: Array<string | { id?: string; code?: string; name?: string; roleCode?: string; roleName?: string }>;
  userRoles?: Array<string | { id?: string; roleId?: string; code?: string; name?: string; roleCode?: string; roleName?: string; role?: { id?: string; code?: string; name?: string } }>;
  primaryRole?: string | { id?: string; code?: string; name?: string; roleCode?: string; roleName?: string };
  roleIds?: string[];
  branchId?: string;
  branchName?: string;
  branchCode?: string;
  branch?: { id?: string; name?: string; code?: string; branchName?: string; branchCode?: string };
  warehouseId?: string;
  permissions?: Array<string | { code?: string; name?: string }>;
  scope?: {
    branchScopeMode?: string;
    warehouseScopeMode?: string;
    branches?: Array<{ id: string; code?: string; name?: string }>;
  };
  isSystemAdmin?: boolean;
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

export interface ResetPasswordPayload {
  newPassword?: string;
}

const sanitizeUserMutationPayload = (payload: UserMutationPayload) => {
  const next: Record<string, unknown> = {};

  if (payload.fullName ?? payload.name) next.fullName = payload.fullName ?? payload.name;
  if (payload.username) next.username = payload.username;
  if (payload.email) next.email = payload.email;
  if (payload.phone !== undefined) next.phone = payload.phone;
  if (payload.password) next.password = payload.password;
  if (payload.roleCode) next.roleCode = payload.roleCode;
  if (payload.roleIds?.length) next.roleIds = payload.roleIds;
  if (payload.branchId) next.branchId = payload.branchId;
  if (payload.warehouseId) next.warehouseId = payload.warehouseId;
  if (payload.status) next.status = payload.status;
  if (payload.isActive !== undefined) next.isActive = payload.isActive;

  return next;
};

export const userApi = {
  async list(params: Record<string, any> = {}) {
    const res = await apiClient.get(API_ENDPOINTS.identity.users, { params });
    const payload = unwrapResponse<any>(res.data);
    return normalizeUserList(payload);
  },
  async create(payload: UserMutationPayload) {
    const res = await apiClient.post(API_ENDPOINTS.identity.users, sanitizeUserMutationPayload(payload));
    return unwrapResponse<AdminUser>(res.data);
  },
  async update(id: string, payload: UserMutationPayload) {
    const res = await apiClient.patch(`${API_ENDPOINTS.identity.users}/${id}`, sanitizeUserMutationPayload(payload));
    return unwrapResponse<AdminUser>(res.data);
  },
  async remove(id: string) {
    await apiClient.delete(`${API_ENDPOINTS.identity.users}/${id}`);
  },
  async setActive(id: string, isActive: boolean) {
    const res = await apiClient.patch(`${API_ENDPOINTS.identity.users}/${id}`, { isActive });
    return unwrapResponse<AdminUser>(res.data);
  },
  async resetPassword(id: string, payload: ResetPasswordPayload = {}) {
    const res = await apiClient.post(`${API_ENDPOINTS.identity.users}/${id}/reset-password`, payload);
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
