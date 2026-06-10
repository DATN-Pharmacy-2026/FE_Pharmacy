import { useContext } from 'react';
import { BranchContext } from '@stores/branch-context.store';
import { getBranchDisplayName, getWarehouseDisplayName } from '@utils/branch-context';
import type { BranchOption, WarehouseOption, BranchWarehouseContextState } from '@/types/branch-context.types';

type UseBranchContextResult = BranchWarehouseContextState & {
  selectedBranch: BranchOption | null;
  selectedWarehouse: WarehouseOption | null;
  selectedBranchName: string;
  selectedWarehouseName: string;
  hasBranchAccess: (id: string) => boolean;
  hasWarehouseAccess: (id: string) => boolean;
  canAccessPOS: boolean;
  canManageInventory: boolean;
  canAdjustStock: boolean;
  canTransferStock: boolean;
  setSelectedBranch: (id: string | null) => Promise<void>;
  setSelectedWarehouse: (id: string | null) => void;
  initializeFromUser: (user: any) => Promise<void>;
  loadBranches: () => Promise<void>;
  loadWarehouses: (branchId?: string | null) => Promise<void>;
  clearContext: () => void;
  resetInvalidContext: () => void;
};

export const useBranchContext = () => {
  const context = useContext(BranchContext) as unknown as UseBranchContextResult;
  if (context === undefined) {
    throw new Error('useBranchContext must be used within a BranchProvider');
  }

  const selectedBranch = context.branches.find((branch: BranchOption) => branch.id === context.selectedBranchId) || null;
  const selectedWarehouse = context.warehouses.find((warehouse: WarehouseOption) => warehouse.id === context.selectedWarehouseId) || null;

  const result: UseBranchContextResult = {
    ...context,
    selectedBranch,
    selectedWarehouse,
    selectedBranchName: getBranchDisplayName(selectedBranch),
    selectedWarehouseName: getWarehouseDisplayName(selectedWarehouse),
    hasBranchAccess: (id: string) => context.branches.some((branch: BranchOption) => branch.id === id),
    hasWarehouseAccess: (id: string) => context.warehouses.some((warehouse: WarehouseOption) => warehouse.id === id),
    
    // Preparation for scoped guards
    canAccessPOS: selectedBranch?.canAccessPOS || false,
    canManageInventory: selectedBranch?.canManageInventory || false,
    canAdjustStock: selectedWarehouse?.canAdjustStock || false,
    canTransferStock: selectedWarehouse?.canTransferStock || false,
  };

  return result;
};
