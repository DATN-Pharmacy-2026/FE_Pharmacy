import { UserBranchAccess, UserWarehouseAccess } from '@services/auth/auth.types';
import { BranchOption, WarehouseOption } from '@types/branch-context.types';
import { shortId } from './display-labels';

export const mapBranchAccessToOptions = (branchAccess: UserBranchAccess[]): BranchOption[] => {
  return branchAccess.map((access) => ({
    id: access.branchId,
    isDefault: access.isDefaultBranch,
    canAccessPOS: access.canAccessPOS,
    canManageInventory: access.canManageInventory,
    canApproveTransfer: access.canApproveTransfer,
    status: access.status,
  }));
};

export const mapScopeBranchesToOptions = (
  branches: Array<{ id: string; code?: string | null; name?: string | null; isDefault?: boolean }>,
): BranchOption[] =>
  branches.map((branch) => ({
    id: branch.id,
    code: branch.code ?? undefined,
    name: branch.name ?? undefined,
    isDefault: Boolean(branch.isDefault),
    canAccessPOS: true,
    canManageInventory: false,
    canApproveTransfer: false,
    status: 'ACTIVE',
  }));

export const mapWarehouseAccessToOptions = (warehouseAccess: UserWarehouseAccess[]): WarehouseOption[] => {
  return warehouseAccess.map((access) => ({
    id: access.warehouseId,
    canReceiveStock: access.canReceiveStock,
    canTransferStock: access.canTransferStock,
    canAdjustStock: access.canAdjustStock,
    status: access.status,
  }));
};

export const mapScopeWarehousesToOptions = (
  warehouses: Array<{ id: string; code?: string | null; name?: string | null; branchId?: string | null }>,
): WarehouseOption[] =>
  warehouses.map((warehouse) => ({
    id: warehouse.id,
    code: warehouse.code ?? undefined,
    name: warehouse.name ?? undefined,
    branchId: warehouse.branchId ?? undefined,
    canReceiveStock: true,
    canTransferStock: false,
    canAdjustStock: false,
    status: 'ACTIVE',
  }));

export const isBranchAllowed = (branches: BranchOption[], branchId: string): boolean => {
  if (branches.length === 0) return true;
  return branches.some((b) => b.id === branchId);
};

export const isWarehouseAllowed = (warehouses: WarehouseOption[], warehouseId: string): boolean => {
  if (warehouses.length === 0) return true;
  return warehouses.some((w) => w.id === warehouseId);
};

export const getDefaultBranch = (branches: BranchOption[]): BranchOption | null => {
  return branches.find((b) => b.isDefault) || branches[0] || null;
};

export const getFirstWarehouse = (warehouses: WarehouseOption[]): WarehouseOption | null => {
  return warehouses[0] || null;
};

export const getBranchDisplayName = (branch: BranchOption | null): string => {
  if (!branch) return 'Chưa xác định chi nhánh';
  if (branch.code && branch.name) return `${branch.code} - ${branch.name}`;
  return branch.name || branch.code || (branch.id ? shortId(branch.id) : 'Chưa xác định chi nhánh');
};

export const getWarehouseDisplayName = (warehouse: WarehouseOption | null): string => {
  if (!warehouse) return 'Chưa xác định kho';
  if (warehouse.code && warehouse.name) return `${warehouse.code} - ${warehouse.name}`;
  return warehouse.name || warehouse.code || (warehouse.id ? shortId(warehouse.id) : 'Chưa xác định kho');
};
