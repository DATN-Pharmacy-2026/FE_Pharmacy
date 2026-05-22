import React, { useEffect, useState } from 'react';
import { inventoryApi } from '@services/operation/operation.api';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import type { InventoryRow } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';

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

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await inventoryApi.list({ page, limit: 20, q: q || undefined, branchId: selectedBranchId || undefined, warehouseId: selectedWarehouseId || undefined, lowStock: lowStock || undefined });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError('Khong tai duoc ton kho.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, selectedBranchId, selectedWarehouseId, lowStock]);

  const cols: AppTableColumn<InventoryRow>[] = [
    { header: 'San pham', cell: (r) => r.productName || r.productId || '-' },
    { header: 'SKU', cell: (r) => r.sku || '-' },
    { header: 'So luong', cell: (r) => r.quantity },
    { header: 'Reserved', cell: (r) => r.reservedQuantity ?? 0 },
    { header: 'Available', cell: (r) => r.availableQuantity ?? r.quantity },
    { header: 'Trang thai', cell: (r) => ((r.availableQuantity ?? r.quantity) <= 0 ? <span data-testid='inventory-low-stock-badge' className='text-red-600 text-xs'>Het hang</span> : ((r.availableQuantity ?? r.quantity) < 10 ? <span data-testid='inventory-low-stock-badge' className='text-amber-600 text-xs'>Sap het</span> : 'Con hang')) },
  ];

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState title='Ton kho' message={error} retry={load} />;

  return (
    <div data-testid='admin-inventory-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Ton kho</h1>
      <div className='grid grid-cols-1 md:grid-cols-4 gap-2'>
        <input data-testid='table-search-input' className='md:col-span-2 border rounded px-3 py-2' placeholder='Tim theo ten/SKU' value={q} onChange={(e) => setQ(e.target.value)} />
        <input data-testid='inventory-branch-filter' className='border rounded px-3 py-2' value={selectedBranchId || ''} readOnly placeholder='Branch context' />
        <input data-testid='inventory-warehouse-filter' className='border rounded px-3 py-2' value={selectedWarehouseId || ''} readOnly placeholder='Warehouse context' />
      </div>
      <label className='inline-flex items-center gap-2'><input data-testid='inventory-low-stock-filter' type='checkbox' checked={lowStock} onChange={(e) => { setLowStock(e.target.checked); setPage(1); }} /> Chi hien thi sap het/h?t</label>
      {items.length === 0 ? <EmptyState title='Khong co ton kho' /> : (
        <>
          <AppTable<InventoryRow> tableTestId='inventory-table' columns={cols} data={items} rowKey={(r) => r.id} rowTestId={() => 'inventory-row'} />
          <AppCard noPadding><AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /></AppCard>
        </>
      )}
    </div>
  );
};

export default InventoryPage;


