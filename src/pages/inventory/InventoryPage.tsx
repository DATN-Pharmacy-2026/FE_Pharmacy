import React, { useEffect, useMemo, useState } from 'react';
import { inventoryApi, branchApi, warehouseApi } from '@services/operation/operation.api';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import type { InventoryRow } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { toVietnameseApiError } from '@utils/api-error';
import { formatBranchLabel, formatWarehouseLabel, formatProductLabel } from '@utils/display-labels';

const InventoryPage: React.FC = () => {
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [items, setItems] = useState<InventoryRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [branchMap, setBranchMap] = useState<Record<string, { id: string; code?: string; name?: string }>>({});
  const [warehouseMap, setWarehouseMap] = useState<Record<string, { id: string; code?: string; name?: string; branchId?: string }>>({});

  const load = async () => {
    try {
      setIsLoading(true);
      const [res, branches, warehouses] = await Promise.all([
        inventoryApi.list({ page, limit: 20, q: q || undefined, branchId: selectedBranchId || undefined, warehouseId: selectedWarehouseId || undefined, lowStock: lowStock || undefined }),
        branchApi.list({ page: 1, limit: 100 }),
        warehouseApi.list({ page: 1, limit: 100 }),
      ]);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setBranchMap(Object.fromEntries(branches.items.map((b) => [b.id, b])));
      setWarehouseMap(Object.fromEntries(warehouses.items.map((w) => [w.id, w])));
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, 'Không tải được tồn kho.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, selectedBranchId, selectedWarehouseId, lowStock]);

  const selectedBranchLabel = useMemo(() => formatBranchLabel(branchMap[selectedBranchId || '']), [branchMap, selectedBranchId]);
  const selectedWarehouseLabel = useMemo(() => {
    const warehouse = warehouseMap[selectedWarehouseId || ''];
    const branchName = warehouse?.branchId ? branchMap[warehouse.branchId]?.name : undefined;
    return formatWarehouseLabel(warehouse, branchName);
  }, [warehouseMap, branchMap, selectedWarehouseId]);

  const cols: AppTableColumn<InventoryRow>[] = [
    { header: 'Sản phẩm', cell: (r) => formatProductLabel({ id: r.productId, sku: r.sku, name: r.productName }) },
    { header: 'SKU', cell: (r) => r.sku || '-' },
    { header: 'Chi nhánh', cell: (r) => formatBranchLabel(branchMap[r.branchId || '']) },
    {
      header: 'Kho',
      cell: (r) => {
        const warehouse = warehouseMap[r.warehouseId || ''];
        const branchName = warehouse?.branchId ? branchMap[warehouse.branchId]?.name : undefined;
        return formatWarehouseLabel(warehouse, branchName);
      },
    },
    { header: 'On-hand', cell: (r) => r.quantity },
    { header: 'Reserved', cell: (r) => r.reservedQuantity ?? 0 },
    { header: 'Available', cell: (r) => r.availableQuantity ?? r.quantity },
    {
      header: 'Trạng thái',
      cell: (r) => ((r.availableQuantity ?? r.quantity) <= 0
        ? <span data-testid='inventory-low-stock-badge' className='text-xs text-red-600'>Hết hàng</span>
        : ((r.availableQuantity ?? r.quantity) < 10
          ? <span data-testid='inventory-low-stock-badge' className='text-xs text-amber-600'>Sắp hết</span>
          : 'Còn hàng')),
    },
  ];

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState title='Tồn kho' message={error} retry={load} />;

  return (
    <div data-testid='admin-inventory-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Tồn kho</h1>
      <div className='grid grid-cols-1 gap-2 md:grid-cols-4'>
        <input data-testid='table-search-input' className='rounded border px-3 py-2 md:col-span-2' placeholder='Tìm theo tên/SKU' value={q} onChange={(e) => setQ(e.target.value)} />
        <input data-testid='inventory-branch-filter' className='rounded border px-3 py-2' value={selectedBranchId ? selectedBranchLabel : ''} readOnly placeholder='Ngữ cảnh chi nhánh' />
        <input data-testid='inventory-warehouse-filter' className='rounded border px-3 py-2' value={selectedWarehouseId ? selectedWarehouseLabel : ''} readOnly placeholder='Ngữ cảnh kho' />
      </div>
      <label className='inline-flex items-center gap-2'>
        <input data-testid='inventory-low-stock-filter' type='checkbox' checked={lowStock} onChange={(e) => { setLowStock(e.target.checked); setPage(1); }} />
        Chỉ hiển thị sắp hết/hết
      </label>
      {items.length === 0 ? (
        <EmptyState title='Không có tồn kho' />
      ) : (
        <>
          <AppTable<InventoryRow> tableTestId='inventory-table' columns={cols} data={items} rowKey={(r) => r.id} rowTestId={() => 'inventory-row'} />
          <AppCard noPadding><AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /></AppCard>
        </>
      )}
    </div>
  );
};

export default InventoryPage;
