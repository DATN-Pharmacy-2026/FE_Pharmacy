import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';
import { 
  LoginRequest, 
  LoginResponse, 
  AuthUser, 
  TokenResponse,
  UserRole,
  RegisterRequest,
  RegisterResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
} from './auth.types';

const normalizeUser = (raw: AuthUser): AuthUser => {
  const roleObjects: UserRole[] = Array.isArray(raw.roles)
    ? raw.roles.map((role: any) =>
        typeof role === 'string' ? { code: role } : { code: role?.code, name: role?.name },
      )
    : [];
  const permissions = Array.isArray(raw.permissions)
    ? [...new Set(raw.permissions.map((p: any) => (typeof p === 'string' ? p : p?.code)).filter(Boolean))]
    : [];

  // Backward-compatible fallback for old /me shape using branchAccess/warehouseAccess.
  const fallbackScope = raw.scope ?? {
    branchScopeMode: (raw.branchAccess && raw.branchAccess.length > 0 ? 'ASSIGNED' : 'NONE') as const,
    warehouseScopeMode: (raw.warehouseAccess && raw.warehouseAccess.length > 0 ? 'ASSIGNED' : 'NONE') as const,
    branches: (raw.branchAccess ?? []).map((b) => ({ id: b.branchId, isDefault: b.isDefaultBranch })),
    warehouses: (raw.warehouseAccess ?? []).map((w) => ({ id: w.warehouseId })),
    defaultBranchId: (raw.branchAccess ?? []).find((b) => b.isDefaultBranch)?.branchId ?? null,
    defaultWarehouseId: (raw.warehouseAccess ?? [])[0]?.warehouseId ?? null,
  };

  const access = raw.access ?? {
    canAccessAdmin: raw.isSystemAdmin || permissions.includes('*') || permissions.includes('admin.access'),
    canAccessPos: raw.isSystemAdmin || permissions.includes('*') || permissions.includes('pos.access'),
  };

  return {
    ...raw,
    name: raw.name ?? raw.fullName,
    roles: roleObjects.filter((r) => Boolean(r.code)),
    permissions,
    scope: fallbackScope,
    access,
  };
};

export const authService = {
  register: async (payload: RegisterRequest): Promise<RegisterResponse> => {
    const { data } = await apiClient.post<RegisterResponse>(API_ENDPOINTS.auth.register, payload);
    return unwrapResponse<RegisterResponse>(data);
  },

  login: async (payload: LoginRequest): Promise<LoginResponse> => {
    const { data } = await apiClient.post<LoginResponse>(API_ENDPOINTS.auth.login, payload);
    const normalized = unwrapResponse<LoginResponse>(data);
    return { ...normalized, user: normalizeUser(normalized.user) };
  },

  forgotPassword: async (payload: ForgotPasswordRequest): Promise<ForgotPasswordResponse> => {
    const { data } = await apiClient.post<ForgotPasswordResponse>(API_ENDPOINTS.auth.forgotPassword, payload);
    return unwrapResponse<ForgotPasswordResponse>(data);
  },

  resetPassword: async (payload: ResetPasswordRequest): Promise<ResetPasswordResponse> => {
    const { data } = await apiClient.post<ResetPasswordResponse>(API_ENDPOINTS.auth.resetPassword, payload);
    return unwrapResponse<ResetPasswordResponse>(data);
  },

  me: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<{ user: AuthUser } | AuthUser>(API_ENDPOINTS.auth.me);
    const normalized = unwrapResponse<{ user: AuthUser } | AuthUser>(data);
    if ('user' in (normalized as Record<string, unknown>)) {
      return normalizeUser((normalized as { user: AuthUser }).user);
    }
    return normalizeUser(normalized as AuthUser);
  },

  refresh: async (refreshToken: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>(API_ENDPOINTS.auth.refresh, { refreshToken });
    return unwrapResponse<TokenResponse>(data);
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post(API_ENDPOINTS.auth.logout);
    } catch (error) {
      console.error('Logout API failed', error);
    }
  },
};
