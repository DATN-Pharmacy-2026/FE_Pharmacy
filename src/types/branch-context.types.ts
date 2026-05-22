export interface BranchOption {
  id: string;
  name?: string;
  code?: string;
  isDefault?: boolean;
  canAccessPOS?: boolean;
  canManageInventory?: boolean;
  canApproveTransfer?: boolean;
  status?: string;
}

export interface WarehouseOption {
  id: string;
  name?: string;
  code?: string;
  branchId?: string;
  canReceiveStock?: boolean;
  canTransferStock?: boolean;
  canAdjustStock?: boolean;
  status?: string;
}

export interface BranchWarehouseContextState {
  selectedBranchId: string | null;
  selectedWarehouseId: string | null;
  branches: BranchOption[];
  warehouses: WarehouseOption[];
  isLoadingBranches: boolean;
  isLoadingWarehouses: boolean;
  branchError: string | null;
  warehouseError: string | null;
  isReady: boolean;
}
