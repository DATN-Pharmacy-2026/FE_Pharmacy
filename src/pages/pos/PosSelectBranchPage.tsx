import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppButton, AppCard } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { ROUTE_PATHS } from '@routes/route-paths';

const PosSelectBranchPage: React.FC = () => {
  const {
    branches,
    warehouses,
    selectedBranchId,
    selectedWarehouseId,
    setSelectedBranch,
    setSelectedWarehouse,
  } = useBranchContext();
  const navigate = useNavigate();
  const [branchId, setBranchId] = useState(selectedBranchId || branches[0]?.id || '');
  const [warehouseId, setWarehouseId] = useState(selectedWarehouseId || warehouses[0]?.id || '');

  const warehouseOptions = useMemo(() => warehouses, [warehouses]);

  if (branches.length === 0) {
    return (
      <div data-testid="pos-select-branch-page" className="rounded border bg-white p-4">
        <p data-testid="pos-no-branch-message">Tài khoản chưa được gán chi nhánh/kho. Vui lòng liên hệ quản trị viên.</p>
      </div>
    );
  }

  const confirm = () => {
    if (!branchId || !warehouseId) return;
    setSelectedBranch(branchId);
    setSelectedWarehouse(warehouseId);
    navigate(ROUTE_PATHS.POS_SALE);
  };

  return (
    <div data-testid="pos-select-branch-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Chọn chi nhánh và kho</h1>
      <AppCard className="space-y-3">
        <label className="text-sm font-medium">Chi nhánh</label>
        <select
          data-testid="pos-branch-select"
          className="w-full rounded border px-3 py-2"
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name || branch.code || branch.id}
            </option>
          ))}
        </select>

        <label className="text-sm font-medium">Kho</label>
        <select
          data-testid="pos-warehouse-select"
          className="w-full rounded border px-3 py-2"
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
        >
          {warehouseOptions.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name || warehouse.code || warehouse.id}
            </option>
          ))}
        </select>

        <AppButton
          data-testid="pos-branch-confirm-button"
          disabled={!branchId || !warehouseId}
          onClick={confirm}
        >
          Bắt đầu bán hàng
        </AppButton>
      </AppCard>
    </div>
  );
};

export default PosSelectBranchPage;
