export type ScopeMode = 'ALL' | 'ASSIGNED' | 'NONE';

export interface UserRole {
  code: string;
  name?: string;
}

export interface UserScopeBranch {
  id: string;
  code?: string | null;
  name?: string | null;
  isDefault?: boolean;
}

export interface UserScopeWarehouse {
  id: string;
  code?: string | null;
  name?: string | null;
  branchId?: string | null;
  isDefault?: boolean;
}

export interface UserScope {
  branchScopeMode: ScopeMode;
  warehouseScopeMode: ScopeMode;
  branches: UserScopeBranch[];
  warehouses: UserScopeWarehouse[];
  defaultBranchId?: string | null;
  defaultWarehouseId?: string | null;
}

export interface UserAccessFlags {
  canAccessAdmin: boolean;
  canAccessPos: boolean;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  name?: string;
  displayName?: string;
  status?: string;
  fullName?: string;
  phone?: string;
  phoneNumber?: string;
  mobile?: string;
  avatarUrl?: string;
  isSystemAdmin: boolean;
  roles: UserRole[];
  permissions: string[];
  scope?: UserScope;
  access?: UserAccessFlags;
  branchAccess?: UserBranchAccess[];
  warehouseAccess?: UserWarehouseAccess[];
}

export interface UserBranchAccess {
  branchId: string;
  roleId?: string;
  canAccessPOS: boolean;
  canManageInventory: boolean;
  canApproveTransfer: boolean;
  isDefaultBranch: boolean;
  status: string;
}

export interface UserWarehouseAccess {
  warehouseId: string;
  roleId?: string;
  canReceiveStock: boolean;
  canTransferStock: boolean;
  canAdjustStock: boolean;
  status: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  username?: string;
  phone?: string;
}

export interface RegisterResponse {
  message: string;
  user: {
    id: string;
    username: string;
    email: string;
    fullName: string;
  };
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  resetLink: string | null;
  user?: {
    email: string;
    fullName: string;
  };
  expiresAt?: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface MeResponse {
  user: AuthUser;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
