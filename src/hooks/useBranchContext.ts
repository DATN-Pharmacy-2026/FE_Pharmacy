import { useContext } from 'react';
import { BranchContext } from '@stores/branch-context.store';
import { getBranchDisplayName, getWarehouseDisplayName } from '@utils/branch-context';

export const useBranchContext = () => {
  const context = useContext(BranchContext);
  if (context === undefined) {
    throw new Error('useBranchContext must be used within a BranchProvider');
  }

  const selectedBranch = context.branches.find(b => b.id === context.selectedBranchId) || null;
  const selectedWarehouse = context.warehouses.find(w => w.id === context.selectedWarehouseId) || null;

  return {
    ...context,
    selectedBranch,
    selectedWarehouse,
    selectedBranchName: getBranchDisplayName(selectedBranch),
    selectedWarehouseName: getWarehouseDisplayName(selectedWarehouse),
    hasBranchAccess: (id: string) => context.branches.some(b => b.id === id),
    hasWarehouseAccess: (id: string) => context.warehouses.some(w => w.id === id),
    
    // Preparation for scoped guards
    canAccessPOS: selectedBranch?.canAccessPOS || false,
    canManageInventory: selectedBranch?.canManageInventory || false,
    canAdjustStock: selectedWarehouse?.canAdjustStock || false,
    canTransferStock: selectedWarehouse?.canTransferStock || false,
  };
};
