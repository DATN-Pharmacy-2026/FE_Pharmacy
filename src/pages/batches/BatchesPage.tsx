import React, { useEffect, useState } from 'react';
import { batchApi } from '@services/operation/operation.api';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import type { BatchRow } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';
import { formatBatchLabel, formatProductLabel } from '@utils/display-labels';

const statusLabel = (expiryDate?: string) => {
  if (!expiryDate) return { text: 'Bình thường', cls: 'text-slate-600' };
  const days = Math.ceil((new Date(expiryDate).getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: 'Đã hết hạn', cls: 'text-red-600' };
  if (days <= 30) return { text: 'Sắp hết hạn', cls: 'text-amber-600' };
  return { text: 'Bình thường', cls: 'text-green-600' };
};

const BatchesPage: React.FC = () => {
  const [items, setItems] = useState<BatchRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await batchApi.list({ page, limit: 20, q: q || undefined, sortBy: 'expiryDate', sortOrder: 'asc' });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, 'Không tải được lô/hạn dùng.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const cols: AppTableColumn<BatchRow>[] = [
    { header: 'Batch', cell: (b) => formatBatchLabel({ id: b.id, batchCode: b.batchCode, expiryDate: b.expiryDate }) },
    { header: 'Sản phẩm', cell: (b) => formatProductLabel({ id: b.productId, name: b.productName }) },
    { header: 'Số lượng', cell: (b) => b.quantity ?? '-' },
    { header: 'Hạn dùng', cell: (b) => b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('vi-VN') : '-' },
    { header: 'Trạng thái', cell: (b) => { const s = statusLabel(b.expiryDate); return <span data-testid='batch-status-badge' className={`text-xs ${s.cls}`}>{s.text}</span>; } },
  ];

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState title='Lô / Hạn dùng' message={error} retry={load} />;

  return (
    <div data-testid='admin-batches-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Lô / Hạn dùng</h1>
      <div className='grid grid-cols-1 gap-2 md:grid-cols-3'>
        <input data-testid='table-search-input' className='rounded border px-3 py-2' placeholder='Tìm batch / sản phẩm' value={q} onChange={(e) => setQ(e.target.value)} />
        <input data-testid='batch-expiry-filter' className='rounded border px-3 py-2' type='date' />
        <label className='inline-flex items-center gap-2'><input data-testid='batch-near-expiry-filter' type='checkbox' /> Sắp hết hạn</label>
      </div>
      {items.length === 0 ? <EmptyState title='Không có lô hàng' /> : (
        <>
          <AppTable<BatchRow> tableTestId='admin-batch-table' columns={cols} data={items} rowKey={(b) => b.id} />
          <AppCard noPadding><AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /></AppCard>
        </>
      )}
    </div>
  );
};

export default BatchesPage;
