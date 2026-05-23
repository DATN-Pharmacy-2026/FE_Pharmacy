import React, { useState } from 'react';
import { fefoApi } from '@services/operation/operation.api';
import { AppButton, AppTable, type AppTableColumn, ErrorState } from '@components/common';
import type { FefoItem } from '@services/operation/operation.types';

const FefoPage: React.FC = () => {
  const [productId, setProductId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [rows, setRows] = useState<FefoItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [insufficient, setInsufficient] = useState(false);

  const submit = async () => {
    if (!productId || quantity <= 0) {
      setError('Vui long nhap product va so luong hop le');
      return;
    }
    try {
      const preview = await fefoApi.preview({ productId, quantity, branchId: branchId || undefined, warehouseId: warehouseId || undefined });
      const res = preview.items;
      setRows(res.sort((a, b) => new Date(a.expiryDate || '').getTime() - new Date(b.expiryDate || '').getTime()));
      setInsufficient(preview.shortageQty > 0);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 403) setError('Bạn không có quyền xem FEFO.');
      else if (e?.response?.status === 404 || e?.response?.status === 405) setError('API FEFO chưa khả dụng.');
      else setError('Không tải được kết quả FEFO.');
      setRows([]);
      setInsufficient(false);
    }
  };

  const cols: AppTableColumn<FefoItem>[] = [
    { header: 'Batch ID', cell: (r) => r.batchId || '-' },
    { header: 'Batch Code', cell: (r) => r.batchCode || '-' },
    { header: 'Expiry', cell: (r) => r.expiryDate ? new Date(r.expiryDate).toLocaleDateString('vi-VN') : '-' },
    { header: 'Allocated', cell: (r) => r.allocatedQuantity ?? 0 },
    { header: 'Remaining', cell: (r) => r.remainingQuantity ?? '-' },
  ];

  return (
    <div data-testid='fefo-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>FEFO Allocation</h1>
      <p className='text-sm text-muted-foreground'>FEFO uu tien lo het han gan nhat truoc.</p>
      <div className='grid grid-cols-1 md:grid-cols-4 gap-2'>
        <input data-testid='fefo-product-select' className='border rounded px-3 py-2' placeholder='Product ID' value={productId} onChange={(e) => setProductId(e.target.value)} />
        <input data-testid='fefo-branch-select' className='border rounded px-3 py-2' placeholder='Branch ID' value={branchId} onChange={(e) => setBranchId(e.target.value)} />
        <input data-testid='fefo-warehouse-select' className='border rounded px-3 py-2' placeholder='Warehouse ID' value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} />
        <input data-testid='fefo-quantity-input' className='border rounded px-3 py-2' type='number' min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value || 1))} />
      </div>
      <AppButton data-testid='fefo-submit-button' onClick={submit}>Kiem tra FEFO</AppButton>
      {error && <ErrorState title='FEFO' message={error} />}
      {insufficient && <div data-testid='fefo-insufficient-stock-alert' className='text-sm text-red-600'>Khong du ton kho cho FEFO</div>}
      {rows.length > 0 && <AppTable<FefoItem> tableTestId='fefo-result-table' columns={cols} data={rows} rowKey={(r) => `${r.batchId || r.batchCode || 'row'}`} />}
    </div>
  );
};

export default FefoPage;

