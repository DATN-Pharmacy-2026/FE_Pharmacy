import React from 'react';
import { useBranchContext } from '@hooks/useBranchContext';
import { getWarehouseDisplayName } from '@utils/branch-context';
import { Warehouse } from 'lucide-react';
import { AppSelect } from '@components/common';

const WarehouseSwitcher: React.FC = () => {
  const { warehouses, selectedWarehouseId, setSelectedWarehouse } = useBranchContext();

  if (warehouses.length === 0) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 cursor-not-allowed text-sm h-9">
        <Warehouse size={16} className="mr-2" />
        <span>No Warehouse Access</span>
      </div>
    );
  }

  const options = warehouses.map(warehouse => ({
    label: getWarehouseDisplayName(warehouse),
    value: warehouse.id
  }));

  return (
    <div data-testid="warehouse-switcher" className="flex items-center gap-2">
      <div className="text-muted-foreground">
        <Warehouse size={18} />
      </div>
      <AppSelect
        options={options}
        value={selectedWarehouseId || undefined}
        onValueChange={setSelectedWarehouse}
        placeholder="Select Warehouse"
        className="w-full min-w-[160px] max-w-[240px]"
      />
    </div>
  );
};

export default WarehouseSwitcher;
