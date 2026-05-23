import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppButton, AppCard } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatBranchLabel, formatWarehouseLabel } from '@utils/display-labels';

const PosSelectBranchPage: React.FC = () => {
  const {
    branches,
    warehouses,
    selectedBranchId,
    selectedWarehouseId,
    isLoadingWarehouses,
    setSelectedBranch,
    setSelectedWarehouse,
  } = useBranchContext();
  const navigate = useNavigate();
  const [branchId, setBranchId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');

  useEffect(() => {
    if (branches.length === 0) {
      setBranchId('');
      return;
    }

    const hasCurrent = selectedBranchId ? branches.some((branch) => branch.id === selectedBranchId) : false;
    const nextBranchId = hasCurrent ? selectedBranchId! : branches[0].id;
    setBranchId(nextBranchId);
  }, [branches, selectedBranchId]);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name || b.code || ''])), [branches]);

  const warehouseOptions = useMemo(() => warehouses, [warehouses]);

  useEffect(() => {
    if (warehouseOptions.length === 0) {
      setWarehouseId('');
      return;
    }

    const hasCurrent = selectedWarehouseId
      ? warehouseOptions.some((warehouse) => warehouse.id === selectedWarehouseId)
      : false;

    if (hasCurrent) {
      setWarehouseId(selectedWarehouseId!);
      return;
    }

    if (!warehouseOptions.some((warehouse) => warehouse.id === warehouseId)) {
      setWarehouseId(warehouseOptions[0].id);
    }
  }, [warehouseOptions, selectedWarehouseId, warehouseId]);

  const handleBranchChange = async (nextBranchId: string) => {
    setBranchId(nextBranchId);
    setWarehouseId('');
    await setSelectedBranch(nextBranchId);
  };

  if (branches.length === 0) {
    return (
      <div data-testid='pos-select-branch-page' className='rounded-xl border border-border bg-card p-4 text-foreground'>
        <p data-testid='pos-no-branch-message'>Không có chi nhánh được phân quyền.</p>
      </div>
    );
  }

  const confirm = () => {
    if (!branchId || !warehouseId) return;
    setSelectedWarehouse(warehouseId);
    navigate(ROUTE_PATHS.POS_SALE);
  };

  return (
    <div data-testid='pos-select-branch-page' className='space-y-4'>
      <h1 className='text-2xl font-bold text-foreground'>Chọn chi nhánh và kho</h1>
      <AppCard className='space-y-4'>
        <div className='space-y-2'>
          <label className='text-sm font-medium text-foreground'>Chi nhánh</label>
          <select
            data-testid='pos-branch-select'
            className='w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            value={branchId}
            onChange={(e) => void handleBranchChange(e.target.value)}
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id} className='bg-card text-foreground'>
                {formatBranchLabel(branch)}
              </option>
            ))}
          </select>
        </div>

        <div className='space-y-2'>
          <label className='text-sm font-medium text-foreground'>Kho</label>
          <select
            data-testid='pos-warehouse-select'
            className='w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            disabled={isLoadingWarehouses || warehouseOptions.length === 0}
          >
            {warehouseOptions.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id} className='bg-card text-foreground'>
                {formatWarehouseLabel(warehouse, branchMap.get(warehouse.branchId || ''))}
              </option>
            ))}
          </select>
          {warehouseOptions.length === 0 && !isLoadingWarehouses && (
            <p className='text-xs text-amber-600 dark:text-amber-400'>Không có kho phù hợp với chi nhánh đã chọn.</p>
          )}
        </div>

        <AppButton data-testid='pos-branch-confirm-button' disabled={!branchId || !warehouseId} onClick={confirm}>
          Bắt đầu bán hàng
        </AppButton>
      </AppCard>
    </div>
  );
};

export default PosSelectBranchPage;
