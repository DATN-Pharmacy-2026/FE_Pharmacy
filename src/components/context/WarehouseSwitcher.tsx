import React from 'react';
import { useBranchContext } from '@hooks/useBranchContext';
import { getWarehouseDisplayName } from '@utils/branch-context';
import { Warehouse } from 'lucide-react';
import { AppSelect } from '@components/common';

const WarehouseSwitcher: React.FC<{ hidden?: boolean }> = ({ hidden = false }) => {
  const {
    warehouses,
    selectedWarehouseId,
    setSelectedWarehouse,
    selectedBranchId,
    isLoadingWarehouses,
    warehouseError,
  } = useBranchContext();

  if (hidden) return null;

  if (!selectedBranchId) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 text-sm h-9">
        <Warehouse size={16} className="mr-2" />
        <span>Chọn chi nhánh</span>
      </div>
    );
  }

  if (isLoadingWarehouses) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 text-sm h-9">
        <Warehouse size={16} className="mr-2" />
        <span>Đang tải danh sách kho...</span>
      </div>
    );
  }

  if (warehouses.length === 0) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 cursor-not-allowed text-sm h-9">
        <Warehouse size={16} className="mr-2" />
        <span>{warehouseError || 'Chưa có kho'}</span>
      </div>
    );
  }

  const options = warehouses.map((warehouse) => ({
    label: getWarehouseDisplayName(warehouse),
    value: warehouse.id,
  }));

  return (
    <div data-testid="admin-warehouse-selector" className="flex items-center gap-2">
      <div className="text-muted-foreground">
        <Warehouse size={18} />
      </div>
      <AppSelect
        options={options}
        value={selectedWarehouseId || undefined}
        onValueChange={(value) => setSelectedWarehouse(value)}
        placeholder="Chọn kho"
        className="w-full min-w-[160px] max-w-[240px]"
      />
    </div>
  );
};

export default WarehouseSwitcher;
